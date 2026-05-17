const User = require('../models/User');
const jwt = require('jsonwebtoken');

// Helper to generate JWT
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET || 'secret123', {
        expiresIn: process.env.JWT_EXPIRE || '30d'
    });
};

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
//
// Self-registration is citizen-only. The `role` field in the request body is
// IGNORED — accepting it would let any anonymous caller self-promote to
// admin/officer/appellate. Staff accounts must be provisioned by an existing
// admin through a separate authenticated endpoint.
exports.register = async (req, res) => {
    try {
        const { name, phone, email, password, panchayatWard } = req.body;

        // Check if user already exists
        let user = await User.findOne({ phone });
        if (user) {
            return res.status(400).json({ success: false, error: 'User with this phone already exists' });
        }

        // Create user — role hard-coded to citizen for public registration.
        user = await User.create({
            name,
            phone,
            email,
            password,
            role: 'citizen',
            panchayatWard,
        });

        // Create token
        const token = generateToken(user._id);

        res.status(201).json({
            success: true,
            token,
            user: sanitizeUser(user),
        });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
};

// Strip password and return a consistent user shape to the client.
const sanitizeUser = (user) => ({
    id: user._id,
    _id: user._id,
    name: user.name,
    phone: user.phone,
    email: user.email,
    role: user.role,
    panchayatWard: user.panchayatWard,
    profileImage: user.profileImage,
    languagePreference: user.languagePreference,
    address: user.address,
    notificationPreferences: user.notificationPreferences,
});

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
//
// Accepts either:
//   { identifier, password }  — preferred; identifier can be phone or email
//   { phone, password }       — legacy shape, still works (treated as identifier)
exports.login = async (req, res) => {
    try {
        const { identifier, phone, password } = req.body;
        const id = (identifier || phone || '').toString().trim();

        if (!id || !password) {
            return res.status(400).json({ success: false, error: 'Please provide phone/email and password' });
        }

        // Decide which field to look up by. We keep the heuristic deliberately
        // narrow: presence of '@' means email, otherwise phone. Email lookups
        // are case-insensitive because the field is stored case-sensitive but
        // users rarely capitalise emails consistently.
        const isEmail = id.includes('@');
        const query = isEmail
            ? { email: new RegExp(`^${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }
            : { phone: id };

        const user = await User.findOne(query).select('+password');

        if (!user) {
            return res.status(401).json({ success: false, error: 'Invalid credentials' });
        }

        const isMatch = await user.matchPassword(password);
        if (!isMatch) {
            return res.status(401).json({ success: false, error: 'Invalid credentials' });
        }

        const token = generateToken(user._id);

        res.status(200).json({
            success: true,
            token,
            user: sanitizeUser(user),
        });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
};

// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        res.status(200).json({ success: true, data: user });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
};
