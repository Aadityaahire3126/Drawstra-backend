
const Roster = require("../models/Roster");
const RosterEntry = require("../models/RosterEntry");
const Employee = require("../models/Employee");
const Assignment = require("../models/Assignment");
const WorkingRule = require("../models/WorkingRule");
const Holiday = require("../models/Holiday");
const Leave = require("../models/Leave");

// Get weekday name
const getDayName = (date) => {
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    timeZone: "UTC"
  });
};

// Normalize date to UTC midnight
const getDateOnly = (date) => {
  const value = new Date(date);

  return new Date(
    Date.UTC(
      value.getUTCFullYear(),
      value.getUTCMonth(),
      value.getUTCDate()
    )
  );
};

// Check whether two dates represent the same day
const isSameDay = (date1, date2) => {
  return getDateOnly(date1).getTime() ===
    getDateOnly(date2).getTime();
};

// Check whether date is within a date range
const isWithinRange = (date, start, end) => {
  const current = getDateOnly(date).getTime();
  const startTime = getDateOnly(start).getTime();

  return current >= startTime &&
    (!end || current <= getDateOnly(end).getTime());
};

// Generate monthly roster
const generateMonthlyRoster = async ({
  month,
  year,
  name,
  notes,
  createdBy
}) => {
  let roster = null;

  try {
    // 1. Validate input
    if (
      !Number.isInteger(month) ||
      month < 1 ||
      month > 12 ||
      !Number.isInteger(year) ||
      year < 2026 ||
      !createdBy
    ) {
      throw new Error("Valid month, year and createdBy are required.");
    }

    // 2. Check existing roster
    const existingRoster = await Roster.findOne({
      month,
      year
    });

    if (existingRoster) {
      throw new Error("Roster already exists for this month.");
    }

    // 3. Calculate month date range
    const startDate = new Date(Date.UTC(year, month - 1, 1));
    const endDate = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

    // 4. Get active employees
    const employees = await Employee.find({
      isActive: true
    });

    if (!employees.length) {
      throw new Error("No active employees found.");
    }

    // 5. Get active assignments
    const assignments = await Assignment.find({
      isActive: true,
      assignedFrom: { $lte: endDate },
      $or: [
        { assignedTo: null },
        { assignedTo: { $gte: startDate } }
      ]
    });

    if (!assignments.length) {
      throw new Error("No active assignments found.");
    }

    // 6. Get active working rules
    const workingRules = await WorkingRule.find({
      isActive: true,
      effectiveFrom: { $lte: endDate },
      $or: [
        { effectiveTo: null },
        { effectiveTo: { $gte: startDate } }
      ]
    });

    // 7. Get holidays
    const holidays = await Holiday.find({
      isActive: true,
      date: {
        $gte: startDate,
        $lte: endDate
      }
    });

    // 8. Get approved leaves overlapping this month
    const approvedLeaves = await Leave.find({
      status: "approved",
      startDate: { $lte: endDate },
      endDate: { $gte: startDate }
    });

    // 9. Group assignments employee-wise
    const assignmentMap = new Map();

    assignments.forEach((assignment) => {
      const employeeId = assignment.employee.toString();

      if (!assignmentMap.has(employeeId)) {
        assignmentMap.set(employeeId, []);
      }

      assignmentMap.get(employeeId).push(assignment);
    });

    // 10. Group leaves employee-wise
    const leaveMap = new Map();

    approvedLeaves.forEach((leave) => {
      const employeeId = leave.employee.toString();

      if (!leaveMap.has(employeeId)) {
        leaveMap.set(employeeId, []);
      }

      leaveMap.get(employeeId).push(leave);
    });

    // 11. Create draft roster
    roster = await Roster.create({
      name: name || `Roster - ${month}/${year}`,
      month,
      year,
      status: "draft",
      notes,
      createdBy
    });

    const rosterEntries = [];

    // 12. Generate entries for each day
    const totalDays = new Date(
      Date.UTC(year, month, 0)
    ).getUTCDate();

    for (let day = 1; day <= totalDays; day++) {
      const currentDate = new Date(
        Date.UTC(year, month - 1, day)
      );

      const dayName = getDayName(currentDate);

      for (const employee of employees) {
        const employeeId = employee._id.toString();

        // 13. Check approved leave first
        const employeeLeaves = leaveMap.get(employeeId) || [];

        const approvedLeave = employeeLeaves.find((leave) =>
          isWithinRange(
            currentDate,
            leave.startDate,
            leave.endDate
          )
        );

        if (approvedLeave) {
          rosterEntries.push({
            roster: roster._id,
            employee: employee._id,
            date: currentDate,
            status: "leave",
            source: "automatic",
            notes: `${approvedLeave.leaveType}: ${approvedLeave.reason}`
          });

          continue;
        }

        // 14. Find employee assignments
        const employeeAssignments =
          assignmentMap.get(employeeId) || [];

        const selectedAssignment = employeeAssignments.find(
          (assignment) =>
            isWithinRange(
              currentDate,
              assignment.assignedFrom,
              assignment.assignedTo
            )
        );

        // No assignment available
        if (!selectedAssignment) {
          continue;
        }

        // 15. Check weekly off
        const isWeeklyOff =
          employee.weeklyOffs?.includes(dayName);

        if (isWeeklyOff) {
          rosterEntries.push({
            roster: roster._id,
            employee: employee._id,
            date: currentDate,
            status: "weekly_off",
            source: "automatic",
            notes: "Weekly off"
          });

          continue;
        }

        // 16. Find matching working rule
        const matchingRule = workingRules.find((rule) =>
          rule.brand.toString() ===
            selectedAssignment.brand.toString() &&
          rule.process.toString() ===
            selectedAssignment.process.toString() &&
          isWithinRange(
            currentDate,
            rule.effectiveFrom,
            rule.effectiveTo
          )
        );

        // No matching working rule
        if (!matchingRule) {
          continue;
        }

        // 17. Check operating day
        if (!matchingRule.operatingDays.includes(dayName)) {
          continue;
        }

        // 18. Find applicable holiday
        const applicableHoliday = holidays.find((holiday) => {
          if (!isSameDay(holiday.date, currentDate)) {
            return false;
          }

          if (holiday.appliesTo === "all") {
            return true;
          }

          if (
            holiday.appliesTo === "brand" &&
            holiday.brand?.toString() ===
              selectedAssignment.brand.toString()
          ) {
            return true;
          }

          if (
            holiday.appliesTo === "process" &&
            holiday.brand?.toString() ===
              selectedAssignment.brand.toString() &&
            holiday.process?.toString() ===
              selectedAssignment.process.toString()
          ) {
            return true;
          }

          return false;
        });

        // 19. Apply holiday
        if (
          applicableHoliday &&
          (
            applicableHoliday.holidayType !== "public" ||
            matchingRule.closedOnPublicHolidays
          )
        ) {
          rosterEntries.push({
            roster: roster._id,
            employee: employee._id,
            assignment: selectedAssignment._id,
            brand: selectedAssignment.brand,
            process: selectedAssignment.process,
            date: currentDate,
            status: "holiday",
            source: "automatic",
            notes: applicableHoliday.name
          });

          continue;
        }

        // 20. Create scheduled entry
        rosterEntries.push({
          roster: roster._id,
          employee: employee._id,
          assignment: selectedAssignment._id,
          brand: selectedAssignment.brand,
          process: selectedAssignment.process,
          date: currentDate,
          status: "scheduled",
          source: "automatic",
          notes: "Automatically generated"
        });
      }
    }

    // 21. Save entries
    if (rosterEntries.length > 0) {
      await RosterEntry.insertMany(rosterEntries);
    }

    // 22. Return result
    return {
      roster,
      totalEmployees: employees.length,
      totalAssignments: assignments.length,
      totalWorkingRules: workingRules.length,
      totalHolidays: holidays.length,
      totalApprovedLeaves: approvedLeaves.length,
      totalEntries: rosterEntries.length,
      message: "Monthly roster generated successfully."
    };

  } catch (error) {
    // 23. Rollback if generation fails
    if (roster) {
      await RosterEntry.deleteMany({
        roster: roster._id
      });

      await roster.deleteOne();
    }

    throw error;
  }
};

module.exports = generateMonthlyRoster;
