
const Roster = require("../models/Roster");
const RosterEntry = require("../models/RosterEntry");
const Employee = require("../models/Employee");
const Assignment = require("../models/Assignment");
const mongoose = require("mongoose");

const generateMonthlyRoster = require("../services/rosterGenerator");

const {
  detectRosterConflicts
} = require("../services/conflictDetector");

const {
  suggestBackupEmployees
} = require("../services/backupSuggester");

const {
  validateRoster: validateRosterService
} = require("../services/rosterValidator");


// GET ROSTER CONFLICTS
const getRosterConflicts = async (req, res) => {
  try {
    const result = await detectRosterConflicts(req.params.id);

    return res.status(200).json({
      success: true,
      message: "Roster conflict detection completed.",
      data: result
    });
  } catch (error) {
    const statusCode =
      error.message === "Roster not found." ? 404 :
      error.message === "Invalid roster ID." ? 400 : 500;

    return res.status(statusCode).json({
      success: false,
      message: error.message
    });
  }
};


// VALIDATE ROSTER
const validateRosterController = async (req, res) => {
  try {
    const result = await validateRosterService(req.params.id);

    return res.status(200).json({
      success: true,
      message: "Roster validation completed successfully.",
      data: result
    });
  } catch (error) {
    const statusCode =
      error.message === "Roster not found." ? 404 :
      error.message === "Invalid roster ID." ? 400 : 500;

    return res.status(statusCode).json({
      success: false,
      message: error.message
    });
  }
};


// GET BACKUP EMPLOYEE SUGGESTIONS
const getBackupSuggestions = async (req, res) => {
  try {
    const {
      assignmentId,
      rosterId,
      date,
      absentEmployeeId
    } = req.body;

    const result = await suggestBackupEmployees({
      assignmentId,
      rosterId,
      date,
      absentEmployeeId
    });

    return res.status(200).json({
      success: true,
      message: "Backup employees suggested successfully.",
      data: result
    });
  } catch (error) {
    const statusCode =
      error.message.includes("not found") ? 404 :
      error.message.includes("required") ||
      error.message.includes("Invalid") ||
      error.message.includes("does not belong") ||
      error.message.includes("not active") ? 400 : 500;

    return res.status(statusCode).json({
      success: false,
      message: error.message
    });
  }
};


// CREATE MONTHLY ROSTER
const createRoster = async (req, res) => {
  try {
    const { month, year, name, notes } = req.body;

    if (
      !Number.isInteger(month) ||
      month < 1 ||
      month > 12 ||
      !Number.isInteger(year) ||
      year < 2026
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid month and year are required."
      });
    }

    const existingRoster = await Roster.findOne({
      month,
      year
    });

    if (existingRoster) {
      return res.status(409).json({
        success: false,
        message: "Roster already exists for this month."
      });
    }

    const roster = await Roster.create({
      month,
      year,
      name,
      notes,
      createdBy: req.user._id
    });

    return res.status(201).json({
      success: true,
      message: "Monthly roster created successfully.",
      data: roster
    });

  } catch (error) {
    return res.status(error.code === 11000 ? 409 : 500).json({
      success: false,
      message: error.code === 11000
        ? "Roster already exists for this month."
        : error.message
    });
  }
};


// GET ALL ROSTERS
const getRosters = async (req, res) => {
  try {
    const { month, year, status } = req.query;

    const filter = {};

    if (month) filter.month = Number(month);
    if (year) filter.year = Number(year);
    if (status) filter.status = status;

    const rosters = await Roster.find(filter)
      .populate("createdBy", "name email")
      .sort({ year: -1, month: -1 });

    return res.status(200).json({
      success: true,
      count: rosters.length,
      data: rosters
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// GET ROSTER BY ID WITH ENTRIES
const getRosterById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid roster ID."
      });
    }

    const roster = await Roster.findById(id)
      .populate("createdBy", "name email");

    if (!roster) {
      return res.status(404).json({
        success: false,
        message: "Roster not found."
      });
    }

    const entries = await RosterEntry.find({
      roster: id
    })
      .populate("employee", "employeeId name designation")
      .populate("brand", "brandId name")
      .populate("process", "processId name")
      .populate("assignment");

    return res.status(200).json({
      success: true,
      data: {
        roster,
        entries
      }
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// UPDATE ROSTER DETAILS
const updateRoster = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid roster ID."
      });
    }

    const roster = await Roster.findById(id);

    if (!roster) {
      return res.status(404).json({
        success: false,
        message: "Roster not found."
      });
    }

    if (roster.status !== "draft") {
      return res.status(400).json({
        success: false,
        message: "Only draft rosters can be updated."
      });
    }

    if (req.body.name !== undefined) {
      roster.name = req.body.name;
    }

    if (req.body.notes !== undefined) {
      roster.notes = req.body.notes;
    }

    await roster.save();

    return res.status(200).json({
      success: true,
      message: "Roster updated successfully.",
      data: roster
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// DELETE DRAFT ROSTER
const deleteRoster = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid roster ID."
      });
    }

    const roster = await Roster.findById(id);

    if (!roster) {
      return res.status(404).json({
        success: false,
        message: "Roster not found."
      });
    }

    if (roster.status !== "draft") {
      return res.status(400).json({
        success: false,
        message: "Only draft rosters can be deleted."
      });
    }

    await RosterEntry.deleteMany({ roster: id });
    await roster.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Draft roster and its entries deleted successfully."
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// ADD ROSTER ENTRY
const createRosterEntry = async (req, res) => {
  try {
    const {
      roster,
      employee,
      assignment,
      brand,
      process,
      date,
      status = "scheduled",
      shift,
      notes
    } = req.body;

    if (!roster || !employee || !date) {
      return res.status(400).json({
        success: false,
        message: "Roster, employee and date are required."
      });
    }

    const ids = [roster, employee];

    if (assignment) ids.push(assignment);
    if (brand) ids.push(brand);
    if (process) ids.push(process);

    if (!ids.every(id => mongoose.Types.ObjectId.isValid(id))) {
      return res.status(400).json({
        success: false,
        message: "One or more IDs are invalid."
      });
    }

    const selectedRoster = await Roster.findById(roster);

    if (!selectedRoster) {
      return res.status(404).json({
        success: false,
        message: "Roster not found."
      });
    }

    if (selectedRoster.status !== "draft") {
      return res.status(400).json({
        success: false,
        message: "Entries can only be added to draft rosters."
      });
    }

    const selectedDate = new Date(date);

    if (Number.isNaN(selectedDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid schedule date."
      });
    }

    const utcDate = new Date(Date.UTC(
      selectedDate.getUTCFullYear(),
      selectedDate.getUTCMonth(),
      selectedDate.getUTCDate()
    ));

    if (
      utcDate.getUTCMonth() + 1 !== selectedRoster.month ||
      utcDate.getUTCFullYear() !== selectedRoster.year
    ) {
      return res.status(400).json({
        success: false,
        message: "Entry date must belong to the roster month."
      });
    }

    const selectedEmployee = await Employee.findOne({
      _id: employee,
      isActive: true
    });

    if (!selectedEmployee) {
      return res.status(404).json({
        success: false,
        message: "Active employee not found."
      });
    }

    if (!["scheduled", "weekly_off", "leave", "holiday"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid roster entry status."
      });
    }

    if (status === "scheduled") {
      if (!assignment) {
        return res.status(400).json({
          success: false,
          message: "Assignment is required for scheduled entries."
        });
      }

      const selectedAssignment = await Assignment.findOne({
        _id: assignment,
        employee,
        isActive: true
      });

      if (!selectedAssignment) {
        return res.status(400).json({
          success: false,
          message: "Active assignment not found for this employee."
        });
      }

      if (
        (brand && brand !== selectedAssignment.brand.toString()) ||
        (process && process !== selectedAssignment.process.toString())
      ) {
        return res.status(400).json({
          success: false,
          message: "Brand or process does not match the assignment."
        });
      }

      const duplicate = await RosterEntry.findOne({
        roster,
        employee,
        date: utcDate,
        process: selectedAssignment.process,
        status: "scheduled"
      });

      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "This employee already has an entry for this process and date."
        });
      }

      const entry = await RosterEntry.create({
        roster,
        employee,
        assignment,
        brand: selectedAssignment.brand,
        process: selectedAssignment.process,
        date: utcDate,
        status,
        shift,
        source: "manual",
        notes
      });

      return res.status(201).json({
        success: true,
        message: "Roster entry created successfully.",
        data: entry
      });
    }

    const entry = await RosterEntry.create({
      roster,
      employee,
      date: utcDate,
      status,
      shift,
      source: "manual",
      notes
    });

    return res.status(201).json({
      success: true,
      message: "Roster entry created successfully.",
      data: entry
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// UPDATE ROSTER ENTRY - MANUAL EDITING
const updateRosterEntry = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      employee,
      assignment,
      date,
      status,
      shift,
      notes
    } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid roster entry ID."
      });
    }

    const entry = await RosterEntry.findById(id);

    if (!entry) {
      return res.status(404).json({
        success: false,
        message: "Roster entry not found."
      });
    }

    const roster = await Roster.findById(entry.roster);

    if (!roster || roster.status !== "draft") {
      return res.status(400).json({
        success: false,
        message: "Only entries in draft rosters can be edited."
      });
    }

    const selectedEmployeeId = employee || entry.employee;
    const selectedAssignmentId = assignment || entry.assignment;
    const selectedStatus = status || entry.status;
    const selectedDate = date !== undefined
      ? new Date(date)
      : new Date(entry.date);

    if (!mongoose.Types.ObjectId.isValid(selectedEmployeeId.toString())) {
      return res.status(400).json({
        success: false,
        message: "Invalid employee ID."
      });
    }

    if (Number.isNaN(selectedDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid schedule date."
      });
    }

    const utcDate = new Date(Date.UTC(
      selectedDate.getUTCFullYear(),
      selectedDate.getUTCMonth(),
      selectedDate.getUTCDate()
    ));

    if (
      utcDate.getUTCMonth() + 1 !== roster.month ||
      utcDate.getUTCFullYear() !== roster.year
    ) {
      return res.status(400).json({
        success: false,
        message: "Entry date must belong to the roster month."
      });
    }

    const selectedEmployee = await Employee.findOne({
      _id: selectedEmployeeId,
      isActive: true
    });

    if (!selectedEmployee) {
      return res.status(404).json({
        success: false,
        message: "Active employee not found."
      });
    }

    const allowedStatuses = [
      "scheduled",
      "weekly_off",
      "leave",
      "holiday"
    ];

    if (!allowedStatuses.includes(selectedStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid roster entry status."
      });
    }

    if (selectedStatus === "scheduled") {
      if (!selectedAssignmentId) {
        return res.status(400).json({
          success: false,
          message: "Assignment is required for scheduled entries."
        });
      }

      if (!mongoose.Types.ObjectId.isValid(selectedAssignmentId.toString())) {
        return res.status(400).json({
          success: false,
          message: "Invalid assignment ID."
        });
      }

      const selectedAssignment = await Assignment.findOne({
        _id: selectedAssignmentId,
        employee: selectedEmployeeId,
        isActive: true
      });

      if (!selectedAssignment) {
        return res.status(400).json({
          success: false,
          message: "Active assignment not found for this employee."
        });
      }

      const assignedFrom = new Date(selectedAssignment.assignedFrom);
      const assignedTo = selectedAssignment.assignedTo
        ? new Date(selectedAssignment.assignedTo)
        : null;

      const assignmentStart = Date.UTC(
        assignedFrom.getUTCFullYear(),
        assignedFrom.getUTCMonth(),
        assignedFrom.getUTCDate()
      );

      const assignmentEnd = assignedTo
        ? Date.UTC(
            assignedTo.getUTCFullYear(),
            assignedTo.getUTCMonth(),
            assignedTo.getUTCDate()
          )
        : null;

      if (
        utcDate.getTime() < assignmentStart ||
        (assignmentEnd !== null && utcDate.getTime() > assignmentEnd)
      ) {
        return res.status(400).json({
          success: false,
          message: "Assignment is not valid for the selected date."
        });
      }

      const dayName = utcDate.toLocaleDateString("en-US", {
        weekday: "long",
        timeZone: "UTC"
      });

      if (selectedEmployee.weeklyOffs.includes(dayName)) {
        return res.status(400).json({
          success: false,
          message: "Employee cannot be scheduled on their weekly off."
        });
      }

      const duplicate = await RosterEntry.findOne({
        _id: { $ne: entry._id },
        roster: roster._id,
        employee: selectedEmployeeId,
        date: utcDate,
        process: selectedAssignment.process,
        status: "scheduled"
      });

      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "Employee already has an entry for this process and date."
        });
      }

      entry.assignment = selectedAssignment._id;
      entry.brand = selectedAssignment.brand;
      entry.process = selectedAssignment.process;

    } else {
      entry.assignment = null;
      entry.brand = null;
      entry.process = null;
    }

    entry.employee = selectedEmployeeId;
    entry.date = utcDate;
    entry.status = selectedStatus;

    if (shift !== undefined) {
      entry.shift = shift;
    }

    if (notes !== undefined) {
      entry.notes = notes;
    }

    // Do not allow client to control source.
    entry.source = "manual";

    await entry.save();

    return res.status(200).json({
      success: true,
      message: "Roster entry updated successfully.",
      data: entry
    });

  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};


// DELETE ROSTER ENTRY
const deleteRosterEntry = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid roster entry ID."
      });
    }

    const entry = await RosterEntry.findById(id);

    if (!entry) {
      return res.status(404).json({
        success: false,
        message: "Roster entry not found."
      });
    }

    const roster = await Roster.findById(entry.roster);

    if (!roster || roster.status !== "draft") {
      return res.status(400).json({
        success: false,
        message: "Only entries in draft rosters can be deleted."
      });
    }

    await entry.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Roster entry deleted successfully."
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// GENERATE MONTHLY ROSTER
const generateRoster = async (req, res) => {
  try {
    const { month, year, name, notes } = req.body;

    const result = await generateMonthlyRoster({
      month,
      year,
      name,
      notes,
      createdBy: req.user._id
    });

    return res.status(201).json({
      success: true,
      message: "Monthly roster generated successfully.",
      data: result
    });

  } catch (error) {
    const statusCode =
      error.code === 11000 ||
      error.message.includes("already exists")
        ? 409
        : error.message.includes("required") ||
          error.message.includes("No active employees")
          ? 400
          : 500;

    return res.status(statusCode).json({
      success: false,
      message: error.message
    });
  }
};


// EXPORT CONTROLLERS
module.exports = {
  createRoster,
  getRosters,
  getRosterById,
  updateRoster,
  deleteRoster,
  createRosterEntry,
  updateRosterEntry,
  deleteRosterEntry,
  generateRoster,
  getRosterConflicts,
  getBackupSuggestions,
  validateRosterController
};
