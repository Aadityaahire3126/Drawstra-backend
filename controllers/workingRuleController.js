
const WorkingRule = require("../models/WorkingRule");
const Brand = require("../models/Brand");
const Process = require("../models/Process");
const mongoose = require("mongoose");

// CREATE WORKING RULE
const createWorkingRule = async (req, res) => {
  try {
    const {
      brand,
      process,
      operatingDays,
      closedOnPublicHolidays,
      minimumStaffing,
      effectiveFrom,
      effectiveTo
    } = req.body;

    if (!brand || !process || !operatingDays?.length) {
      return res.status(400).json({
        success: false,
        message: "Brand, process and operating days are required."
      });
    }

    if (
      !mongoose.Types.ObjectId.isValid(brand) ||
      !mongoose.Types.ObjectId.isValid(process)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid brand or process ID."
      });
    }

    const existingBrand = await Brand.findOne({
      _id: brand,
      isActive: true
    });

    if (!existingBrand) {
      return res.status(404).json({
        success: false,
        message: "Active brand not found."
      });
    }

    const existingProcess = await Process.findOne({
      _id: process,
      isActive: true
    });

    if (!existingProcess) {
      return res.status(404).json({
        success: false,
        message: "Active process not found."
      });
    }

    if (existingProcess.brand.toString() !== brand) {
      return res.status(400).json({
        success: false,
        message: "Selected process does not belong to this brand."
      });
    }

    const duplicateRule = await WorkingRule.findOne({
      process,
      isActive: true
    });

    if (duplicateRule) {
      return res.status(409).json({
        success: false,
        message: "Working rule already exists for this process."
      });
    }

    const workingRule = await WorkingRule.create({
      brand,
      process,
      operatingDays,
      closedOnPublicHolidays,
      minimumStaffing,
      effectiveFrom,
      effectiveTo
    });

    return res.status(201).json({
      success: true,
      message: "Working rule created successfully.",
      data: workingRule
    });

  } catch (error) {
    console.error("Create Working Rule Error:", error);

    return res.status(error.code === 11000 ? 409 : 500).json({
      success: false,
      message: error.code === 11000
        ? "Working rule already exists for this process."
        : error.message
    });
  }
};


// GET ALL WORKING RULES
const getWorkingRules = async (req, res) => {
  try {
    const { brand, process, isActive } = req.query;

    const filter = {};

    if (brand) filter.brand = brand;
    if (process) filter.process = process;

    if (isActive !== undefined) {
      filter.isActive = isActive === "true";
    }

    const workingRules = await WorkingRule.find(filter)
      .populate("brand", "brandId name")
      .populate("process", "processId name")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: workingRules.length,
      data: workingRules
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// GET WORKING RULE BY ID
const getWorkingRuleById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid working rule ID."
      });
    }

    const workingRule = await WorkingRule.findById(id)
      .populate("brand", "brandId name")
      .populate("process", "processId name");

    if (!workingRule) {
      return res.status(404).json({
        success: false,
        message: "Working rule not found."
      });
    }

    return res.status(200).json({
      success: true,
      data: workingRule
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// UPDATE WORKING RULE
const updateWorkingRule = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid working rule ID."
      });
    }

    const workingRule = await WorkingRule.findById(id);

    if (!workingRule) {
      return res.status(404).json({
        success: false,
        message: "Working rule not found."
      });
    }

    const {
      brand,
      process,
      operatingDays,
      closedOnPublicHolidays,
      minimumStaffing,
      effectiveFrom,
      effectiveTo,
      isActive
    } = req.body;

    const newBrand = brand ?? workingRule.brand.toString();
    const newProcess = process ?? workingRule.process.toString();

    if (
      !mongoose.Types.ObjectId.isValid(newBrand) ||
      !mongoose.Types.ObjectId.isValid(newProcess)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid brand or process ID."
      });
    }

    const existingBrand = await Brand.findOne({
      _id: newBrand,
      isActive: true
    });

    const existingProcess = await Process.findOne({
      _id: newProcess,
      isActive: true
    });

    if (!existingBrand || !existingProcess) {
      return res.status(404).json({
        success: false,
        message: "Active brand or process not found."
      });
    }

    if (existingProcess.brand.toString() !== newBrand) {
      return res.status(400).json({
        success: false,
        message: "Selected process does not belong to this brand."
      });
    }

    if (process || isActive === true) {
      const duplicateRule = await WorkingRule.findOne({
        process: newProcess,
        isActive: true,
        _id: { $ne: id }
      });

      if (duplicateRule) {
        return res.status(409).json({
          success: false,
          message: "Another active rule already exists for this process."
        });
      }
    }

    if (brand !== undefined) workingRule.brand = brand;
    if (process !== undefined) workingRule.process = process;
    if (operatingDays !== undefined) workingRule.operatingDays = operatingDays;
    if (closedOnPublicHolidays !== undefined) {
      workingRule.closedOnPublicHolidays = closedOnPublicHolidays;
    }
    if (minimumStaffing !== undefined) {
      workingRule.minimumStaffing = minimumStaffing;
    }
    if (effectiveFrom !== undefined) workingRule.effectiveFrom = effectiveFrom;
    if (effectiveTo !== undefined) workingRule.effectiveTo = effectiveTo;
    if (isActive !== undefined) workingRule.isActive = isActive;

    await workingRule.save();

    return res.status(200).json({
      success: true,
      message: "Working rule updated successfully.",
      data: workingRule
    });

  } catch (error) {
    return res.status(error.code === 11000 ? 409 : 500).json({
      success: false,
      message: error.code === 11000
        ? "Working rule already exists for this process."
        : error.message
    });
  }
};


// DELETE WORKING RULE (SOFT DELETE)
const deleteWorkingRule = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid working rule ID."
      });
    }

    const workingRule = await WorkingRule.findById(id);

    if (!workingRule) {
      return res.status(404).json({
        success: false,
        message: "Working rule not found."
      });
    }

    workingRule.isActive = false;
    await workingRule.save();

    return res.status(200).json({
      success: true,
      message: "Working rule deactivated successfully."
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


module.exports = {
  createWorkingRule,
  getWorkingRules,
  getWorkingRuleById,
  updateWorkingRule,
  deleteWorkingRule
};
