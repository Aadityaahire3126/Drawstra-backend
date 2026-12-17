
const Holiday = require("../models/Holiday");
const Brand = require("../models/Brand");
const Process = require("../models/Process");
const mongoose = require("mongoose");

// Helper: Validate holiday data
const validateHoliday = async (data) => {
  const { appliesTo, brand, process } = data;

  if (!["all", "brand", "process"].includes(appliesTo)) {
    return "Invalid holiday scope.";
  }

  if (appliesTo === "all") {
    return null;
  }

  if (!brand || !mongoose.Types.ObjectId.isValid(brand)) {
    return "Valid brand ID is required.";
  }

  const existingBrand = await Brand.findOne({
    _id: brand,
    isActive: true
  });

  if (!existingBrand) {
    return "Active brand not found.";
  }

  if (appliesTo === "process") {
    if (!process || !mongoose.Types.ObjectId.isValid(process)) {
      return "Valid process ID is required.";
    }

    const existingProcess = await Process.findOne({
      _id: process,
      brand,
      isActive: true
    });

    if (!existingProcess) {
      return "Active process not found under the selected brand.";
    }
  }

  return null;
};

// Helper: Normalize date to UTC midnight
const normalizeDate = (value) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Date(Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate()
  ));
};


// CREATE HOLIDAY
const createHoliday = async (req, res) => {
  try {
    const {
      name,
      date,
      holidayType,
      appliesTo = "all",
      brand,
      process,
      description
    } = req.body;

    if (!name || !date) {
      return res.status(400).json({
        success: false,
        message: "Holiday name and date are required."
      });
    }

    const normalizedDate = normalizeDate(date);

    if (!normalizedDate) {
      return res.status(400).json({
        success: false,
        message: "Invalid holiday date."
      });
    }

    const validationError = await validateHoliday({
      appliesTo,
      brand,
      process
    });

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError
      });
    }

    const duplicateHoliday = await Holiday.findOne({
      name: name.trim(),
      date: normalizedDate,
      appliesTo,
      brand: appliesTo === "all" ? null : brand,
      process: appliesTo === "process" ? process : null,
      isActive: true
    });

    if (duplicateHoliday) {
      return res.status(409).json({
        success: false,
        message: "This holiday already exists."
      });
    }

    const holiday = await Holiday.create({
      name,
      date: normalizedDate,
      holidayType,
      appliesTo,
      brand: appliesTo === "all" ? null : brand,
      process: appliesTo === "process" ? process : null,
      description
    });

    return res.status(201).json({
      success: true,
      message: "Holiday created successfully.",
      data: holiday
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// GET ALL HOLIDAYS
const getHolidays = async (req, res) => {
  try {
    const { year, brand, process, holidayType, appliesTo, isActive } = req.query;

    const filter = {};

    if (year) {
      const selectedYear = Number(year);

      if (
        !Number.isInteger(selectedYear) ||
        selectedYear < 1900 ||
        selectedYear > 9999
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid year."
        });
      }

      filter.date = {
        $gte: new Date(Date.UTC(selectedYear, 0, 1)),
        $lt: new Date(Date.UTC(selectedYear + 1, 0, 1))
      };
    }

    if (brand) filter.brand = brand;
    if (process) filter.process = process;
    if (holidayType) filter.holidayType = holidayType;
    if (appliesTo) filter.appliesTo = appliesTo;

    if (isActive !== undefined) {
      filter.isActive = isActive === "true";
    }

    const holidays = await Holiday.find(filter)
      .populate("brand", "brandId name")
      .populate("process", "processId name")
      .sort({ date: 1 });

    return res.status(200).json({
      success: true,
      count: holidays.length,
      data: holidays
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// GET HOLIDAY BY ID
const getHolidayById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid holiday ID."
      });
    }

    const holiday = await Holiday.findById(id)
      .populate("brand", "brandId name")
      .populate("process", "processId name");

    if (!holiday) {
      return res.status(404).json({
        success: false,
        message: "Holiday not found."
      });
    }

    return res.status(200).json({
      success: true,
      data: holiday
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// UPDATE HOLIDAY
const updateHoliday = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid holiday ID."
      });
    }

    const holiday = await Holiday.findById(id);

    if (!holiday) {
      return res.status(404).json({
        success: false,
        message: "Holiday not found."
      });
    }

    const newData = {
      name: req.body.name ?? holiday.name,
      date: req.body.date ?? holiday.date,
      holidayType: req.body.holidayType ?? holiday.holidayType,
      appliesTo: req.body.appliesTo ?? holiday.appliesTo,
      brand: req.body.brand ?? (
        holiday.brand ? holiday.brand.toString() : null
      ),
      process: req.body.process ?? (
        holiday.process ? holiday.process.toString() : null
      ),
      description: req.body.description ?? holiday.description
    };

    if (!newData.name || !newData.date) {
      return res.status(400).json({
        success: false,
        message: "Holiday name and date are required."
      });
    }

    const normalizedDate = normalizeDate(newData.date);

    if (!normalizedDate) {
      return res.status(400).json({
        success: false,
        message: "Invalid holiday date."
      });
    }

    const validationError = await validateHoliday(newData);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError
      });
    }

    const duplicateHoliday = await Holiday.findOne({
      _id: { $ne: id },
      name: newData.name.trim(),
      date: normalizedDate,
      appliesTo: newData.appliesTo,
      brand: newData.appliesTo === "all" ? null : newData.brand,
      process: newData.appliesTo === "process" ? newData.process : null,
      isActive: true
    });

    if (duplicateHoliday) {
      return res.status(409).json({
        success: false,
        message: "Another matching holiday already exists."
      });
    }

    holiday.name = newData.name;
    holiday.date = normalizedDate;
    holiday.holidayType = newData.holidayType;
    holiday.appliesTo = newData.appliesTo;
    holiday.brand = newData.appliesTo === "all" ? null : newData.brand;
    holiday.process = newData.appliesTo === "process" ? newData.process : null;
    holiday.description = newData.description;

    if (req.body.isActive !== undefined) {
      holiday.isActive = req.body.isActive;
    }

    await holiday.save();

    return res.status(200).json({
      success: true,
      message: "Holiday updated successfully.",
      data: holiday
    });

  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};


// DELETE HOLIDAY (SOFT DELETE)
const deleteHoliday = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid holiday ID."
      });
    }

    const holiday = await Holiday.findById(id);

    if (!holiday) {
      return res.status(404).json({
        success: false,
        message: "Holiday not found."
      });
    }

    holiday.isActive = false;
    await holiday.save();

    return res.status(200).json({
      success: true,
      message: "Holiday deactivated successfully."
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


module.exports = {
  createHoliday,
  getHolidays,
  getHolidayById,
  updateHoliday,
  deleteHoliday
};
