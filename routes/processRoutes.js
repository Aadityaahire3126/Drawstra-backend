
const express = require("express");
const router = express.Router();

const {
  createProcess,
  getProcesses,
  getProcessById,
  updateProcess,
  deleteProcess
} = require("../controllers/processController");

const { protect } = require("../middleware/authMiddleware");

// Protect all Process routes
router.use(protect);

// Process CRUD APIs
router.post("/", createProcess);
router.get("/", getProcesses);
router.get("/:id", getProcessById);
router.put("/:id", updateProcess);
router.delete("/:id", deleteProcess);

module.exports = router;
