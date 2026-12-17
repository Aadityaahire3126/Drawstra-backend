
const WorkingRule = require("../models/WorkingRule");
const Brand = require("../models/Brand");
const Process = require("../models/Process");
const mongoose = require("mongoose");

const isValidObjectId = (id) => {
  return mongoose.Types.ObjectId.isValid(id);
};

const validateEffectiveDates = (from, to) => {
  const startDate = new Date(from);

  if (Number.isNaN(startDate.getTime())) {
    return false;
  }

  if (to !== null && to !== undefined && to !== "") {
    const endDate = new Date(to);

    if (
      Number.isNaN(endDate.getTime()) ||
      endDate < startDate
    ) {
      return false;
    }
  }

  return true;
};

// CREATE WORKING RULE
const createWorkingRule = async (req, res) => {
  try {
    const {
      brand,
      process,
      operatingDays,
      closedOnPublicHolidays,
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
      !isValidObjectId(brand) ||
      !isValidObjectId(process)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid brand or process ID."
      });
    }

    if (
      !Array.isArray(operatingDays) ||
      operatingDays.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: "At least one operating day is required."
      });
    }

    const validDays = [
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
      "Sunday"
    ];

    if (
      operatingDays.some(day => !validDays.includes(day)) ||
      new Set(operatingDays).size !== operatingDays.length
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid or duplicate operating days."
      });
    }

    const startDate = effectiveFrom || new Date();
    const endDate = effectiveTo || null;

    if (!validateEffectiveDates(startDate, endDate)) {
      return res.status(400).json({
        success: false,
        message: "Invalid effective dates. End date must be after start date."
      });
    }

    const [existingBrand, existingProcess] = await Promise.all([
      Brand.findOne({ _id: brand, isActive: true }),
      Process.findOne({ _id: process, isActive: true })
    ]);

    if (!existingBrand) {
      return res.status(404).json({
        success: false,
        message: "Active brand not found."
      });
    }

    if (!existingProcess) {
      return res.status(404).json({
        success: false,
        message: "Active process not found."
      });
    }

    // Same process can be used with different brands.
    const duplicateRule = await WorkingRule.findOne({
      brand,
      process,
      isActive: true
    });

    if (duplicateRule) {
      return res.status(409).json({
        success: false,
        message: "An active working rule already exists for this brand and process."
      });
    }

    const workingRule = await WorkingRule.create({
      brand,
      process,
      operatingDays,
      closedOnPublicHolidays:
        closedOnPublicHolidays ?? true,
      effectiveFrom: startDate,
      effectiveTo: endDate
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
        ? "An active working rule already exists for this brand and process."
        : error.message
    });
  }
};


// GET ALL WORKING RULES
const getWorkingRules = async (req, res) => {
  try {
    const { brand, process, isActive } = req.query;

    const filter = {};

    if (brand) {
      if (!isValidObjectId(brand)) {
        return res.status(400).json({
          success: false,
          message: "Invalid brand ID."
        });
      }

      filter.brand = brand;
    }

    if (process) {
      if (!isValidObjectId(process)) {
        return res.status(400).json({
          success: false,
          message: "Invalid process ID."
        });
      }

      filter.process = process;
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

    if (!isValidObjectId(id)) {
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

    if (!isValidObjectId(id)) {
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
      effectiveFrom,
      effectiveTo,
      isActive
    } = req.body;

    const newBrand = brand ?? workingRule.brand.toString();
    const newProcess = process ?? workingRule.process.toString();

    const newActiveStatus = isActive ?? workingRule.isActive;

    if (
      !isValidObjectId(newBrand) ||
      !isValidObjectId(newProcess)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid brand or process ID."
      });
    }

    if (
      typeof newActiveStatus !== "boolean"
    ) {
      return res.status(400).json({
        success: false,
        message: "isActive must be a boolean."
      });
    }

    const [existingBrand, existingProcess] = await Promise.all([
      Brand.findOne({ _id: newBrand, isActive: true }),
      Process.findOne({ _id: newProcess, isActive: true })
    ]);

    if (!existingBrand || !existingProcess) {
      return res.status(404).json({
        success: false,
        message: "Active brand or process not found."
      });
    }

    if (operatingDays !== undefined) {
      const validDays = [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday"
      ];

      if (
        !Array.isArray(operatingDays) ||
        operatingDays.length === 0 ||
        operatingDays.some(day => !validDays.includes(day)) ||
        new Set(operatingDays).size !== operatingDays.length
      ) {
        return res.status(400).json({
          success: false,
          message: "Provide valid, unique operating days."
        });
      }
    }

    const newEffectiveFrom =
      effectiveFrom ?? workingRule.effectiveFrom;

    const newEffectiveTo =
      effectiveTo !== undefined
        ? effectiveTo
        : workingRule.effectiveTo;

    if (
      !validateEffectiveDates(
        newEffectiveFrom,
        newEffectiveTo
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid effective dates. End date must be after start date."
      });
    }

    // Check duplicate only when the resulting rule is active.
    if (newActiveStatus) {
      const duplicateRule = await WorkingRule.findOne({
        brand: newBrand,
        process: newProcess,
        isActive: true,
        _id: { $ne: id }
      });

      if (duplicateRule) {
        return res.status(409).json({
          success: false,
          message: "Another active working rule already exists for this brand and process."
        });
      }
    }

    workingRule.brand = newBrand;
    workingRule.process = newProcess;
    workingRule.isActive = newActiveStatus;

    if (operatingDays !== undefined) {
      workingRule.operatingDays = operatingDays;
    }

    if (closedOnPublicHolidays !== undefined) {
      workingRule.closedOnPublicHolidays =
        closedOnPublicHolidays;
    }

    workingRule.effectiveFrom = newEffectiveFrom;
    workingRule.effectiveTo = newEffectiveTo;

    await workingRule.save();

    await workingRule.populate("brand", "brandId name");
    await workingRule.populate("process", "processId name");

    return res.status(200).json({
      success: true,
      message: "Working rule updated successfully.",
      data: workingRule
    });

  } catch (error) {
    console.error("Update Working Rule Error:", error);

    return res.status(error.code === 11000 ? 409 : 500).json({
      success: false,
      message: error.code === 11000
        ? "Another active working rule already exists for this brand and process."
        : error.message
    });
  }
};


// DELETE WORKING RULE (SOFT DELETE)
const deleteWorkingRule = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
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

    if (!workingRule.isActive) {
      return res.status(400).json({
        success: false,
        message: "Working rule is already inactive."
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
