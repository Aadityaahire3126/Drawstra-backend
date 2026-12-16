
const express = require("express");
const router = express.Router();

const {
  createPod,
  getPods,
  getPodById,
  updatePod,
  deletePod
} = require("../controllers/podController");

const { protect } = require("../middleware/authMiddleware");

router.use(protect);

router.post("/", createPod);
router.get("/", getPods);
router.get("/:id", getPodById);
router.put("/:id", updatePod);
router.delete("/:id", deletePod);

module.exports = router;
