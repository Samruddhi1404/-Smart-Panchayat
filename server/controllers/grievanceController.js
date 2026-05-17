const mongoose = require('mongoose');
const Grievance = require('../models/Grievance');
const User = require('../models/User');
const { sendSMS } = require('../services/smsService');
const cloudinary = require('../config/cloudinary');
const { notifyUser, notifyRole, shortId, sendSmsToUser } = require('../services/notificationService');

const isValidObjectId = (id) => mongoose.isValidObjectId(id);

// Upload a single buffer to Cloudinary and return its secure URL.
const streamUpload = (buffer) => {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: "smart_panchayat_grievances", resource_type: "auto" },
          (error, result) => {
            if (result) resolve(result);
            else reject(error);
          }
        );
        stream.end(buffer);
    });
};

// @desc    Create new grievance
// @route   POST /api/grievances
// @access  Private (Citizen)
exports.createGrievance = async (req, res) => {
    try {
        const { category, subject, description, address, coordinates, contactMobile, contactEmail, priority } = req.body;

        const mediaUrls = [];
        if (req.files && req.files.length > 0) {
            if (!cloudinary.isConfigured) {
                // Cloudinary not configured — let the grievance go through without
                // media rather than failing the whole submission.
                console.warn('[grievance] skipping image upload (cloudinary not configured)');
            } else {
                for (const file of req.files) {
                    try {
                        const result = await streamUpload(file.buffer);
                        mediaUrls.push(result.secure_url);
                    } catch (uploadErr) {
                        // One failed upload shouldn't kill the whole grievance.
                        console.error('[grievance] cloudinary upload failed:', uploadErr?.message || uploadErr);
                    }
                }
            }
        }

        // Address must be supplied by the client. We used to silently substitute
        // 'Mock Address Based on Coords' here, which made the schema's
        // required:true on location.address effectively a no-op.
        if (!address || !String(address).trim()) {
            return res.status(400).json({ success: false, error: 'Please provide an address' });
        }

        // Coordinates are optional; parse defensively so a bad payload doesn't 500.
        let parsedCoords;
        if (coordinates) {
            try {
                parsedCoords = typeof coordinates === 'string' ? JSON.parse(coordinates) : coordinates;
            } catch (_) {
                return res.status(400).json({ success: false, error: 'Coordinates must be a valid JSON array [lng, lat]' });
            }
        }

        // Auto-assign: prefer an officer in the same ward as the citizen,
        // fall back to any officer if none match. In production this would
        // also consider category specialisation and current workload.
        const officer =
            (req.user.panchayatWard
                ? await User.findOne({ role: 'officer', panchayatWard: req.user.panchayatWard })
                : null) ||
            await User.findOne({ role: 'officer' });

        const grievance = await Grievance.create({
            citizenId: req.user.id,
            category,
            subject,
            description,
            location: {
                address: String(address).trim(),
                coordinates: parsedCoords,
            },
            media: mediaUrls,
            contactMobile,
            contactEmail,
            priority,
            assignedTo: officer ? officer._id : undefined,
        });

        // Fire-and-forget side effects
        const ref = shortId(grievance._id);
        // SMS goes to the contact number on the form (which may differ from the
        // citizen's account number — they could be filing on someone else's behalf).
        // We still honor the citizen's SMS preference because that's the user
        // we have a relationship with.
        if (req.user.notificationPreferences?.sms !== false) {
            sendSMS(
                contactMobile || req.user.phone,
                `Your Smart Panchayat grievance has been registered. ID: ${ref}`
            );
        }

        notifyUser(req.user.id, {
            title: 'Grievance registered',
            message: `Your grievance (ID ${ref}) has been registered and queued for review.`,
            type: 'registration',
            relatedGrievance: grievance._id,
        });
        if (officer) {
            notifyUser(officer._id, {
                title: 'New grievance assigned',
                message: `A ${category} grievance (ID ${ref}) has been assigned to you.`,
                type: 'assignment',
                relatedGrievance: grievance._id,
            });
        }

        res.status(201).json({
            success: true,
            data: grievance
        });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
};

// Map common alias values for the `status` query param so the frontend can use
// kebab-case while the DB stores Title Case.
const STATUS_ALIASES = {
    pending: 'Pending',
    'in-progress': 'In Progress',
    progress: 'In Progress',
    'in progress': 'In Progress',
    resolved: 'Resolved',
    escalated: 'Escalated',
};

const normalizeStatus = (raw) => {
    if (!raw) return null;
    if (raw === 'all') return null;
    const lower = String(raw).toLowerCase();
    return STATUS_ALIASES[lower] || raw;
};

// @desc    Get all grievances
// @route   GET /api/grievances
// @access  Private (Citizen sees own, Officer sees assigned, Appellate sees escalated, Admin sees all)
exports.getGrievances = async (req, res) => {
    try {
        const filter = {};

        // RBAC scope
        if (req.user.role === 'citizen') {
            filter.citizenId = req.user._id;
        } else if (req.user.role === 'officer') {
            filter.assignedTo = req.user._id;
        } else if (req.user.role === 'appellate') {
            // Appellate scope: anything currently Escalated, OR anything they
            // have already decided on (status may have flipped to In Progress
            // or Resolved as a result of the decision). The 'reviewed' query
            // below narrows this further into Pending vs Submitted tabs.
            filter.$or = [
                { status: 'Escalated' },
                { 'appellateDecision.decidedAt': { $exists: true } },
            ];
        }

        // Status filter from the client.
        // - Citizen/Officer/Admin can filter by any status.
        // - Appellate cannot, because their scope is already a status-shaped $or.
        const status = normalizeStatus(req.query.status);
        if (status && req.user.role !== 'appellate') {
            filter.status = status;
        }

        // Category / priority filters (skipped when 'all' or empty)
        if (req.query.category && req.query.category !== 'all') {
            filter.category = req.query.category;
        }
        if (req.query.priority && req.query.priority !== 'all') {
            filter.priority = req.query.priority;
        }

        // Appellate-only: split pending review from submitted decisions.
        if (req.user.role === 'appellate') {
            if (req.query.reviewed === 'true') {
                filter['appellateDecision.decidedAt'] = { $exists: true };
            } else if (req.query.reviewed === 'false' || !req.query.reviewed) {
                filter['appellateDecision.decidedAt'] = { $exists: false };
            }
        }

        // Free-text search across subject, description, and address.
        if (req.query.search) {
            const term = String(req.query.search).trim();
            if (term) {
                const safe = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                const re = new RegExp(safe, 'i');
                filter.$or = [
                    { subject: re },
                    { description: re },
                    { 'location.address': re },
                ];
            }
        }

        // Sort: -createdAt (default), createdAt, priority, deadline
        let sortSpec = '-createdAt';
        if (req.query.sort) {
            const allowed = ['createdAt', '-createdAt', 'priority', '-priority', 'deadline', '-deadline'];
            if (allowed.includes(req.query.sort)) sortSpec = req.query.sort;
        }

        // Pagination
        const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
        const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
        const startIndex = (page - 1) * limit;

        const total = await Grievance.countDocuments(filter);
        const grievances = await Grievance.find(filter)
            .populate('citizenId', 'name phone')
            .populate('assignedTo', 'name')
            .populate('feedback')
            .sort(sortSpec)
            .skip(startIndex)
            .limit(limit);

        const pagination = {};
        if (startIndex + grievances.length < total) pagination.next = { page: page + 1, limit };
        if (startIndex > 0) pagination.prev = { page: page - 1, limit };

        res.status(200).json({
            success: true,
            count: grievances.length,
            total,
            pagination,
            data: grievances,
        });
    } catch (err) {
        console.error('[grievance] getGrievances error:', err);
        res.status(400).json({ success: false, error: err.message });
    }
};

// @desc    Update grievance status
// @route   PUT /api/grievances/:id/status
// @access  Private (Officer/Admin)
exports.updateGrievanceStatus = async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ success: false, error: 'Invalid grievance id' });
        }
        const grievance = await Grievance.findById(req.params.id);

        if (!grievance) {
            return res.status(404).json({ success: false, error: 'Grievance not found' });
        }

        // Officers can only update grievances assigned to them; admin/appellate
        // bypass this check.
        if (req.user.role === 'officer' && (!grievance.assignedTo || grievance.assignedTo.toString() !== req.user.id)) {
             return res.status(403).json({ success: false, error: 'Not authorized to update this grievance' });
        }

        const newStatus = req.body.status;
        const remarks = req.body.remarks;

        const statusChanged = newStatus && newStatus !== grievance.status;
        if (statusChanged) {
            grievance.statusHistory.push({
                status: newStatus,
                changedAt: new Date(),
                changedBy: req.user._id,
                remarks: remarks,
            });
            grievance.status = newStatus;
        }

        await grievance.save();

        if (statusChanged) {
            const ref = shortId(grievance._id);
            if (grievance.status === 'Resolved') {
                // SMS to the contactMobile on the grievance (could be a relative's
                // phone) — gated on the citizen-owner's preference.
                sendSmsToUser(grievance.citizenId, `Your grievance ID ${ref} has been resolved.`);
                notifyUser(grievance.citizenId, {
                    title: 'Grievance resolved',
                    message: `Your grievance (ID ${ref}) has been marked resolved. Please submit your feedback.`,
                    type: 'resolution',
                    relatedGrievance: grievance._id,
                });
            } else {
                notifyUser(grievance.citizenId, {
                    title: `Status updated: ${grievance.status}`,
                    message: `Your grievance (ID ${ref}) is now ${grievance.status}.${remarks ? ' Remarks: ' + String(remarks).slice(0, 140) : ''}`,
                    type: 'general',
                    relatedGrievance: grievance._id,
                });
            }
        }

        res.status(200).json({ success: true, data: grievance });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
};

// @desc    Get grievance by ID
// @route   GET /api/grievances/:id
// @access  Private
exports.getGrievanceById = async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ success: false, error: 'Invalid grievance id' });
        }
        const grievance = await Grievance.findById(req.params.id)
            .populate('citizenId', 'name phone email')
            .populate('assignedTo', 'name phone')
            .populate('feedback');

        if (!grievance) {
            return res.status(404).json({ success: false, error: 'Grievance not found' });
        }

        // RBAC: citizens can only see their own; officers can only see ones
        // assigned to them. Appellate/admin can see anything.
        if (req.user.role === 'citizen' && grievance.citizenId._id.toString() !== req.user.id) {
            return res.status(403).json({ success: false, error: 'Not authorized' });
        }
        if (req.user.role === 'officer' && grievance.assignedTo && grievance.assignedTo._id.toString() !== req.user.id) {
            return res.status(403).json({ success: false, error: 'Not authorized' });
        }

        res.status(200).json({ success: true, data: grievance });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
};

// @desc    Submit appellate decision on an escalated grievance
// @route   PUT /api/grievances/:id/appellate-decision
// @access  Private (Appellate)
exports.submitAppellateDecision = async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ success: false, error: 'Invalid grievance id' });
        }
        const grievance = await Grievance.findById(req.params.id);
        if (!grievance) {
            return res.status(404).json({ success: false, error: 'Grievance not found' });
        }
        if (grievance.status !== 'Escalated') {
            return res.status(400).json({ success: false, error: 'Only escalated grievances can be reviewed' });
        }
        if (grievance.appellateDecision && grievance.appellateDecision.decidedAt) {
            return res.status(400).json({ success: false, error: 'Appellate decision already submitted' });
        }

        const { outcome, remarks, directedActions, timelineDays } = req.body;
        const allowedOutcomes = ['uphold', 'rework', 'reassign'];
        if (!outcome || !allowedOutcomes.includes(outcome)) {
            return res.status(400).json({ success: false, error: 'Invalid or missing outcome' });
        }
        if (!remarks || !remarks.trim()) {
            return res.status(400).json({ success: false, error: 'Decision remarks are required' });
        }

        grievance.appellateDecision = {
            outcome,
            remarks: remarks.trim(),
            directedActions: directedActions ? directedActions.trim() : undefined,
            timelineDays: timelineDays ? parseInt(timelineDays, 10) : undefined,
            decidedAt: new Date(),
            decidedBy: req.user._id,
        };

        // Outcome → status transition
        let newStatus = grievance.status;
        if (outcome === 'uphold') newStatus = 'Resolved';
        else if (outcome === 'rework' || outcome === 'reassign') newStatus = 'In Progress';

        if (newStatus !== grievance.status) {
            grievance.statusHistory.push({
                status: newStatus,
                changedAt: new Date(),
                changedBy: req.user._id,
                remarks: `Appellate decision: ${outcome}. ${remarks.trim().slice(0, 200)}`,
            });
            grievance.status = newStatus;
        }

        await grievance.save();

        // Notify citizen, assigned officer, and admins.
        const ref = shortId(grievance._id);
        notifyUser(grievance.citizenId, {
            title: 'Appellate decision issued',
            message: `Your appeal on grievance (ID ${ref}) has been decided: ${outcome.toUpperCase()}. ${remarks.trim().slice(0, 140)}`,
            type: 'escalation',
            relatedGrievance: grievance._id,
        });
        if (grievance.assignedTo) {
            notifyUser(grievance.assignedTo, {
                title: 'Appellate ruling on your grievance',
                message: `The Appellate Authority has ruled "${outcome.toUpperCase()}" on grievance (ID ${ref}).`,
                type: 'escalation',
                relatedGrievance: grievance._id,
            });
        }

        res.status(200).json({ success: true, data: grievance });
    } catch (err) {
        console.error('[grievance] submitAppellateDecision error:', err);
        res.status(400).json({ success: false, error: err.message });
    }
};

// @desc    Get dashboard statistics
// @route   GET /api/grievances/stats/dashboard
// @access  Private
exports.getDashboardStats = async (req, res) => {
    try {
        const scope = {};
        if (req.user.role === 'citizen') {
            scope.citizenId = req.user._id;
        } else if (req.user.role === 'officer') {
            scope.assignedTo = req.user._id;
        } else if (req.user.role === 'appellate') {
            // Match the list-endpoint scope: anything currently Escalated OR
            // any case the appellate has decided on (status may have flipped).
            scope.$or = [
                { status: 'Escalated' },
                { 'appellateDecision.decidedAt': { $exists: true } },
            ];
        }

        const [total, pending, inProgress, resolved, escalated] = await Promise.all([
            Grievance.countDocuments(scope),
            Grievance.countDocuments({ ...scope, status: 'Pending' }),
            Grievance.countDocuments({ ...scope, status: 'In Progress' }),
            Grievance.countDocuments({ ...scope, status: 'Resolved' }),
            Grievance.countDocuments({ ...scope, status: 'Escalated' }),
        ]);

        const extras = {};
        if (req.user.role === 'appellate') {
            const [pendingReview, submittedDecisions] = await Promise.all([
                Grievance.countDocuments({ ...scope, 'appellateDecision.decidedAt': { $exists: false } }),
                Grievance.countDocuments({ ...scope, 'appellateDecision.decidedAt': { $exists: true } }),
            ]);
            extras.pendingReview = pendingReview;
            extras.submittedDecisions = submittedDecisions;
        }

        res.status(200).json({
            success: true,
            data: { total, pending, inProgress, resolved, escalated, ...extras },
        });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
};
