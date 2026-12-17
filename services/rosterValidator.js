
const mongoose = require("mongoose");

const Roster = require("../models/Roster");
const RosterEntry = require("../models/RosterEntry");

// Get weekday name
const getDayName = (date) => {
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    timeZone: "UTC"
  });
};

// Validate monthly roster
const validateRoster = async (rosterId) => {

  // 1. Validate roster ID
  if (!mongoose.Types.ObjectId.isValid(rosterId)) {
    throw new Error("Invalid roster ID.");
  }

  // 2. Find roster
  const roster = await Roster.findById(rosterId);

  if (!roster) {
    throw new Error("Roster not found.");
  }

  // 3. Fetch all roster entries
  const entries = await RosterEntry.find({
    roster: rosterId
  })
    .populate("employee")
    .populate("assignment");

  const errors = [];
  const warnings = [];

  const seenEntries = new Set();

  // 4. Validate each entry
  for (const entry of entries) {

    const employee = entry.employee;
    const assignment = entry.assignment;

    if (!employee) {
      errors.push({
        entryId: entry._id,
        message: "Employee not found."
      });

      continue;
    }

    // 5. Check roster date
    const entryDate = new Date(entry.date);

    if (
      entryDate.getUTCMonth() + 1 !== roster.month ||
      entryDate.getUTCFullYear() !== roster.year
    ) {
      errors.push({
        entryId: entry._id,
        employee: employee.name,
        message: "Entry date does not belong to roster month."
      });
    }

    // 6. Check employee availability
    if (!employee.isActive) {
      errors.push({
        entryId: entry._id,
        employee: employee.name,
        message: "Employee is inactive."
      });
    }

    // 7. Check weekly off
    const dayName = getDayName(entryDate);

    const isWeeklyOff =
      employee.weeklyOffs &&
      employee.weeklyOffs.includes(dayName);

    if (entry.status === "scheduled" && isWeeklyOff) {
      errors.push({
        entryId: entry._id,
        employee: employee.name,
        message: "Employee is scheduled on weekly off."
      });
    }

    // 8. Check assignment
    if (entry.status === "scheduled") {

      if (!assignment) {
        errors.push({
          entryId: entry._id,
          employee: employee.name,
          message: "Scheduled entry has no assignment."
        });

        continue;
      }

      if (!assignment.isActive) {
        errors.push({
          entryId: entry._id,
          employee: employee.name,
          message: "Assignment is inactive."
        });
      }

      if (
        assignment.employee.toString() !== employee._id.toString()
      ) {
        errors.push({
          entryId: entry._id,
          employee: employee.name,
          message: "Assignment does not belong to this employee."
        });
      }

      // Check assignment date range
      if (
        assignment.assignedFrom &&
        entryDate < new Date(assignment.assignedFrom)
      ) {
        errors.push({
          entryId: entry._id,
          message: "Entry is before assignment start date."
        });
      }

      if (
        assignment.assignedTo &&
        entryDate > new Date(assignment.assignedTo)
      ) {
        errors.push({
          entryId: entry._id,
          message: "Entry is after assignment end date."
        });
      }
    }

    // 9. Check duplicate entries
    const duplicateKey = [
      employee._id.toString(),
      entryDate.toISOString().split("T")[0],
      entry.process ? entry.process.toString() : "no-process"
    ].join("-");

    if (seenEntries.has(duplicateKey)) {
      errors.push({
        entryId: entry._id,
        employee: employee.name,
        message: "Duplicate roster entry found."
      });
    } else {
      seenEntries.add(duplicateKey);
    }

    // 10. Check missing assignment details
    if (
      entry.status === "scheduled" &&
      (!entry.brand || !entry.process)
    ) {
      warnings.push({
        entryId: entry._id,
        employee: employee.name,
        message: "Brand or process information is missing."
      });
    }
  }

  // 11. Return validation result
  return {
    rosterId: roster._id,
    totalEntries: entries.length,
    valid: errors.length === 0,
    totalErrors: errors.length,
    totalWarnings: warnings.length,
    errors,
    warnings
  };
};

module.exports = {
  validateRoster
};
