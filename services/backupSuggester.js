
const mongoose = require("mongoose");

const Employee = require("../models/Employee");
const Assignment = require("../models/Assignment");
const Roster = require("../models/Roster");
const RosterEntry = require("../models/RosterEntry");

const suggestBackupEmployees = async ({
  assignmentId,
  date,
  rosterId,
  absentEmployeeId
}) => {
  if (
    !mongoose.Types.ObjectId.isValid(assignmentId) ||
    !mongoose.Types.ObjectId.isValid(rosterId) ||
    !date
  ) {
    throw new Error(
      "Valid assignment ID, roster ID and date are required."
    );
  }

  const selectedDate = new Date(date);

  if (Number.isNaN(selectedDate.getTime())) {
    throw new Error("Invalid schedule date.");
  }

  // Normalize date to UTC day
  const startDate = new Date(Date.UTC(
    selectedDate.getUTCFullYear(),
    selectedDate.getUTCMonth(),
    selectedDate.getUTCDate()
  ));

  const endDate = new Date(startDate);
  endDate.setUTCDate(endDate.getUTCDate() + 1);

  // Check roster
  const roster = await Roster.findById(rosterId);

  if (!roster) {
    throw new Error("Roster not found.");
  }

  // Check selected date belongs to roster month
  if (
    startDate.getUTCMonth() + 1 !== roster.month ||
    startDate.getUTCFullYear() !== roster.year
  ) {
    throw new Error("Selected date does not belong to this roster.");
  }

  // Find original assignment
  const originalAssignment = await Assignment.findOne({
    _id: assignmentId,
    isActive: true
  });

  if (!originalAssignment) {
    throw new Error("Active assignment not found.");
  }

  if (
    (originalAssignment.assignedFrom &&
      startDate < new Date(originalAssignment.assignedFrom)) ||
    (originalAssignment.assignedTo &&
      startDate > new Date(originalAssignment.assignedTo))
  ) {
    throw new Error("Assignment is not active on selected date.");
  }

  // Find assignments with the same brand and process
  const candidateAssignments = await Assignment.find({
    isActive: true,
    brand: originalAssignment.brand,
    process: originalAssignment.process,
    assignedFrom: { $lt: endDate },
    $or: [
      { assignedTo: null },
      { assignedTo: { $gte: startDate } }
    ]
  });

  // Get unique employee IDs
  const candidateIds = [
    ...new Set(
      candidateAssignments
        .map(item => item.employee.toString())
        .filter(id =>
          !absentEmployeeId ||
          id !== absentEmployeeId.toString()
        )
    )
  ];

  // Find active employees
  const employees = await Employee.find({
    _id: { $in: candidateIds },
    isActive: true
  });

  // Find employees already scheduled on this date
  const existingEntries = await RosterEntry.find({
    date: {
      $gte: startDate,
      $lt: endDate
    },
    status: "scheduled"
  }).select("employee");

  const scheduledEmployeeIds = new Set(
    existingEntries.map(entry => entry.employee.toString())
  );

  const dayName = startDate.toLocaleDateString("en-US", {
    weekday: "long",
    timeZone: "UTC"
  });

  // Filter eligible backup employees
  const backups = employees.filter(employee => {
    if (scheduledEmployeeIds.has(employee._id.toString())) {
      return false;
    }

    if (
      employee.weeklyOffs &&
      employee.weeklyOffs.includes(dayName)
    ) {
      return false;
    }

    return true;
  });

  return {
    rosterId: roster._id,
    originalAssignment: originalAssignment._id,
    date: startDate,
    totalSuggestions: backups.length,

    backups: backups.map(employee => ({
      employeeId: employee._id,
      name: employee.name,
      employeeCode: employee.employeeId,
      designation: employee.designation
    }))
  };
};

module.exports = {
  suggestBackupEmployees
};
