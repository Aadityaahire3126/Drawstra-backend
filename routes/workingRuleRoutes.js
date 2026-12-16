
const express = require("express");
const router = express.Router();

const {
  createWorkingRule,
  getWorkingRules,
  getWorkingRuleById,
  updateWorkingRule,
  deleteWorkingRule
} = require("../controllers/workingRuleController");

const { protect } = require("../middleware/authMiddleware");

// All routes require authentication
router.use(protect);

router.post("/", createWorkingRule);
router.get("/", getWorkingRules);
router.get("/:id", getWorkingRuleById);
router.put("/:id", updateWorkingRule);
router.delete("/:id", deleteWorkingRule);

module.exports = router;
