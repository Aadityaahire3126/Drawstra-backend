
const Process = require("../models/Process");
const Brand = require("../models/Brand");

// Create Process
const createProcess = async (req, res) => {
  try {
    const { processId, name, description, brand } = req.body;

    if (!processId || !name || !brand) {
      return res.status(400).json({
        success: false,
        message: "Process ID, Name and Brand are required"
      });
    }

    // Check whether Brand exists and is active
    const existingBrand = await Brand.findById(brand);

    if (!existingBrand || !existingBrand.isActive) {
      return res.status(404).json({
        success: false,
        message: "Active Brand not found"
      });
    }

    // Check duplicate Process ID
    const duplicateProcess = await Process.findOne({
      processId: processId.toUpperCase()
    });

    if (duplicateProcess) {
      return res.status(409).json({
        success: false,
        message: "Process ID already exists"
      });
    }

    const process = await Process.create({
      processId,
      name,
      description,
      brand
    });

    return res.status(201).json({
      success: true,
      message: "Process created successfully",
      process
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get All Processes
const getProcesses = async (req, res) => {
  try {
    const { search, brand, isActive } = req.query;

    const filter = {};

    if (search) {
      filter.$or = [
        { processId: { $regex: search, $options: "i" } },
        { name: { $regex: search, $options: "i" } }
      ];
    }

    if (brand) filter.brand = brand;

    if (isActive !== undefined) {
      filter.isActive = isActive === "true";
    }

    const processes = await Process.find(filter)
      .populate("brand", "brandId name")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: processes.length,
      processes
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get Single Process
const getProcessById = async (req, res) => {
  try {
    const process = await Process.findById(req.params.id)
      .populate("brand", "brandId name");

    if (!process) {
      return res.status(404).json({
        success: false,
        message: "Process not found"
      });
    }

    return res.status(200).json({
      success: true,
      process
    });

  } catch (error) {
    return res.status(400).json({
      success: false,
      message: "Invalid Process ID"
    });
  }
};

// Update Process
const updateProcess = async (req, res) => {
  try {
    const { name, description, brand, isActive } = req.body;

    const updates = {};

    if (name !== undefined) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (isActive !== undefined) updates.isActive = isActive;

    if (brand !== undefined) {
      const existingBrand = await Brand.findById(brand);

      if (!existingBrand || !existingBrand.isActive) {
        return res.status(404).json({
          success: false,
          message: "Active Brand not found"
        });
      }

      updates.brand = brand;
    }

    const process = await Process.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    ).populate("brand", "brandId name");

    if (!process) {
      return res.status(404).json({
        success: false,
        message: "Process not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Process updated successfully",
      process
    });

  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// Soft Delete Process
const deleteProcess = async (req, res) => {
  try {
    const process = await Process.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!process) {
      return res.status(404).json({
        success: false,
        message: "Process not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Process deactivated successfully"
    });

  } catch (error) {
    return res.status(400).json({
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
