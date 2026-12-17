
const express = require("express");
const router = express.Router();

const {
  getDashboardSummary,
  getMonthlyRosterStats
} = require("../controllers/dashboardController");

const { protect } = require("../middleware/authMiddleware");

router.use(protect);

// Dashboard summary
router.get("/summary", getDashboardSummary);

// Monthly roster statistics
router.get("/monthly-stats", getMonthlyRosterStats);

module.exports = router;
