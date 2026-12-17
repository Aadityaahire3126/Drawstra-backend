
const express = require("express");
const router = express.Router();

const {
  generateRoster,
  createRoster,
  getRosters,
  getRosterById,
  updateRoster,
  deleteRoster,
  createRosterEntry,
  updateRosterEntry,
  deleteRosterEntry,
  getRosterConflicts,
  getBackupSuggestions
} = require("../controllers/rosterController");

const {
  validateAndApproveRoster,
  publishRoster
} = require("../controllers/rosterApprovalController");

const { protect } = require("../middleware/authMiddleware");

router.use(protect);

// Generate monthly roster
router.post("/generate", generateRoster);

// Backup suggestions
router.post("/backup-suggestions", getBackupSuggestions);

// Create and get rosters
router.post("/", createRoster);
router.get("/", getRosters);

// Roster validation, conflicts and publishing
router.get("/:id/conflicts", getRosterConflicts);
router.post("/:id/validate", validateAndApproveRoster);
router.post("/:id/publish", publishRoster);

// Roster entries
router.post("/entries", createRosterEntry);
router.put("/entries/:id", updateRosterEntry);
router.delete("/entries/:id", deleteRosterEntry);

// Roster details
router.get("/:id", getRosterById);
router.put("/:id", updateRoster);
router.delete("/:id", deleteRoster);

module.exports = router;
