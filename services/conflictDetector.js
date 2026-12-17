
const mongoose = require("mongoose");

const Roster = require("../models/Roster");
const RosterEntry = require("../models/RosterEntry");

const detectRosterConflicts = async (rosterId) => {
  if (!mongoose.Types.ObjectId.isValid(rosterId)) {
    throw new Error("Invalid roster ID.");
  }

  const roster = await Roster.findById(rosterId);

  if (!roster) {
    throw new Error("Roster not found.");
  }

  const entries = await RosterEntry.find({
    roster: rosterId
  })
    .populate("employee")
    .populate("assignment");

  const conflicts = [];
  const employeeSchedule = new Map();

  for (const entry of entries) {
    const employee = entry.employee;
    const assignment = entry.assignment;

    if (!employee) {
      conflicts.push({
        type: "EMPLOYEE_NOT_FOUND",
        entryId: entry._id,
        message: "Employee not found."
      });
      continue;
    }

    if (entry.status !== "scheduled") {
      continue;
    }

    const entryDate = new Date(entry.date);

    if (Number.isNaN(entryDate.getTime())) {
      conflicts.push({
        type: "INVALID_DATE",
        entryId: entry._id,
        message: "Invalid roster entry date."
      });
      continue;
    }

    const employeeId = employee._id.toString();

    const dateKey = entryDate.toISOString().split("T")[0];

    const shift = entry.shift || "General";

    const scheduleKey = `${employeeId}-${dateKey}-${shift}`;

    // Duplicate shift check
    if (employeeSchedule.has(scheduleKey)) {
      conflicts.push({
        type: "DUPLICATE_SHIFT",
        entryId: entry._id,
        employeeId: employee._id,
        date: entryDate,
        shift,
        message: "Employee is assigned multiple times in the same shift."
      });
    } else {
      employeeSchedule.set(scheduleKey, entry._id);
    }

    // Employee active check
    if (!employee.isActive) {
      conflicts.push({
        type: "INACTIVE_EMPLOYEE",
        entryId: entry._id,
        employeeId: employee._id,
        message: "Inactive employee is scheduled."
      });
    }

    // Weekly off check
    const dayName = entryDate.toLocaleDateString("en-US", {
      weekday: "long",
      timeZone: "UTC"
    });

    if (
      employee.weeklyOffs &&
      employee.weeklyOffs.includes(dayName)
    ) {
      conflicts.push({
        type: "WEEKLY_OFF_CONFLICT",
        entryId: entry._id,
        employeeId: employee._id,
        message: "Employee is scheduled on a weekly off."
      });
    }

    // Assignment check
    if (!assignment) {
      conflicts.push({
        type: "ASSIGNMENT_MISSING",
        entryId: entry._id,
        message: "Scheduled entry has no assignment."
      });
      continue;
    }

    if (!assignment.isActive) {
      conflicts.push({
        type: "INACTIVE_ASSIGNMENT",
        entryId: entry._id,
        message: "Inactive assignment is being used."
      });
    }

    if (
      !assignment.employee ||
      assignment.employee.toString() !== employeeId
    ) {
      conflicts.push({
        type: "ASSIGNMENT_EMPLOYEE_MISMATCH",
        entryId: entry._id,
        message: "Assignment does not belong to this employee."
      });
    }

    // Assignment date validation
    if (
      assignment.assignedFrom &&
      entryDate < new Date(assignment.assignedFrom)
    ) {
      conflicts.push({
        type: "ASSIGNMENT_NOT_STARTED",
        entryId: entry._id,
        message: "Assignment was not active on this date."
      });
    }

    if (
      assignment.assignedTo &&
      entryDate > new Date(assignment.assignedTo)
    ) {
      conflicts.push({
        type: "ASSIGNMENT_EXPIRED",
        entryId: entry._id,
        message: "Assignment had already expired."
      });
    }
  }

  return {
    rosterId: roster._id,
    totalEntries: entries.length,
    totalConflicts: conflicts.length,
    hasConflicts: conflicts.length > 0,
    conflicts
  };
};

module.exports = {
  detectRosterConflicts
};
