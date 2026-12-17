
const Process = require("../models/Process");
const mongoose = require("mongoose");

// CREATE PROCESS
const createProcess = async (req, res) => {
  try {
    const { processId, name, description } = req.body;

    if (!processId || !name) {
      return res.status(400).json({
        success: false,
        message: "Process ID and name are required."
      });
    }

    const normalizedProcessId = processId.trim().toUpperCase();

    const duplicateProcess = await Process.findOne({
      processId: normalizedProcessId
    });

    if (duplicateProcess) {
      return res.status(409).json({
        success: false,
        message: "Process ID already exists."
      });
    }

    const process = await Process.create({
      processId: normalizedProcessId,
      name: name.trim(),
      description
    });

    return res.status(201).json({
      success: true,
      message: "Process created successfully.",
      data: process
    });

  } catch (error) {
    console.error("Create Process Error:", error);

    return res.status(error.code === 11000 ? 409 : 500).json({
      success: false,
      message: error.code === 11000
        ? "Process ID already exists."
        : error.message
    });
  }
};


// GET ALL PROCESSES
const getProcesses = async (req, res) => {
  try {
    const { search, isActive } = req.query;

    const filter = {};

    if (search) {
      filter.$or = [
        { processId: { $regex: search, $options: "i" } },
        { name: { $regex: search, $options: "i" } }
      ];
    }

    if (isActive !== undefined) {
      if (!["true", "false"].includes(isActive)) {
        return res.status(400).json({
          success: false,
          message: "isActive must be true or false."
        });
      }

      filter.isActive = isActive === "true";
    }

    const processes = await Process.find(filter)
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: processes.length,
      data: processes
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// GET PROCESS BY ID
const getProcessById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid process ID."
      });
    }

    const process = await Process.findById(id);

    if (!process) {
      return res.status(404).json({
        success: false,
        message: "Process not found."
      });
    }

    return res.status(200).json({
      success: true,
      data: process
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// UPDATE PROCESS
const updateProcess = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, isActive } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid process ID."
      });
    }

    const process = await Process.findById(id);

    if (!process) {
      return res.status(404).json({
        success: false,
        message: "Process not found."
      });
    }

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Process name cannot be empty."
        });
      }

      process.name = name.trim();
    }

    if (description !== undefined) {
      process.description = description;
    }

    if (isActive !== undefined) {
      if (typeof isActive !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "isActive must be a boolean."
        });
      }

      process.isActive = isActive;
    }

    await process.save();

    return res.status(200).json({
      success: true,
      message: "Process updated successfully.",
      data: process
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// DELETE PROCESS (SOFT DELETE)
const deleteProcess = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid process ID."
      });
    }

    const process = await Process.findById(id);

    if (!process) {
      return res.status(404).json({
        success: false,
        message: "Process not found."
      });
    }

    if (!process.isActive) {
      return res.status(400).json({
        success: false,
        message: "Process is already inactive."
      });
    }

    process.isActive = false;
    await process.save();

    return res.status(200).json({
      success: true,
      message: "Process deactivated successfully."
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


module.exports = {
  createProcess,
  getProcesses,
  getProcessById,
  updateProcess,
  deleteProcess
};
