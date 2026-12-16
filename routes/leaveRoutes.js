
const express = require("express");
const router = express.Router();

const {
  createLeave,
  getLeaves,
  getLeaveById,
  updateLeave,
  reviewLeave,
  deleteLeave
} = require("../controllers/leaveController");

const { protect } = require("../middleware/authMiddleware");

// All routes require authentication
router.use(protect);

router.post("/", createLeave);
router.get("/", getLeaves);
router.get("/:id", getLeaveById);
router.put("/:id", updateLeave);

// Approve or reject leave
router.patch("/:id/review", reviewLeave);

router.delete("/:id", deleteLeave);

module.exports = router;
