const express = require("express");

const {
  createGrievance,
  getGrievances,
  updateGrievanceStatus,
  getGrievanceById,
  getDashboardStats,
  submitAppellateDecision,
} = require("../controllers/grievanceController");

const { protect, authorize } = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

const router = express.Router();

// Every grievance route requires authentication.
router.use(protect);

router.get("/stats/dashboard", getDashboardStats);

router
  .route("/")
  .post(authorize("citizen"), upload.array("media", 3), createGrievance)
  .get(getGrievances);

router.get("/:id", getGrievanceById);

router
  .route("/:id/status")
  .put(authorize("officer", "admin", "appellate"), updateGrievanceStatus);

router
  .route("/:id/appellate-decision")
  .put(authorize("appellate"), submitAppellateDecision);

module.exports = router;
