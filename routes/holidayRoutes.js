
const express = require("express");
const router = express.Router();

const {
  createHoliday,
  getHolidays,
  getHolidayById,
  updateHoliday,
  deleteHoliday
} = require("../controllers/holidayController");

const { protect } = require("../middleware/authMiddleware");

// Protect all holiday routes
router.use(protect);

router.post("/", createHoliday);
router.get("/", getHolidays);
router.get("/:id", getHolidayById);
router.put("/:id", updateHoliday);
router.delete("/:id", deleteHoliday);

module.exports = router;
