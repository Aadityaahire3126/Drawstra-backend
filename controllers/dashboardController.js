
const Employee = require("../models/Employee");
const Assignment = require("../models/Assignment");
const Roster = require("../models/Roster");
const RosterEntry = require("../models/RosterEntry");
const Leave = require("../models/Leave");
const Brand = require("../models/Brand");
const Process = require("../models/Process");
const Pod = require("../models/Pod");


// GET DASHBOARD SUMMARY
const getDashboardSummary = async (req, res) => {
  try {
    const now = new Date();

    const todayStart = new Date(Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate()
    ));

    const tomorrow = new Date(todayStart);
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);

    // Get published rosters
    const publishedRosters = await Roster.find({
      status: "published"
    }).select("_id");

    const publishedRosterIds = publishedRosters.map(
      roster => roster._id
    );

    const [
      totalEmployees,
      activeEmployees,
      inactiveEmployees,
      activeAssignments,
      totalBrands,
      totalProcesses,
      totalPods,
      totalRosters,
      draftRosters,
      validatedRosters,
      publishedRosterCount,
      pendingLeaves,
      todayScheduled,
      todayWeeklyOff,
      todayOnLeave,
      todayHolidays
    ] = await Promise.all([

      Employee.countDocuments(),

      Employee.countDocuments({
        isActive: true
      }),

      Employee.countDocuments({
        isActive: false
      }),

      Assignment.countDocuments({
        isActive: true
      }),

      Brand.countDocuments({
        isActive: true
      }),

      Process.countDocuments({
        isActive: true
      }),

      Pod.countDocuments({
        isActive: true
      }),

      Roster.countDocuments(),

      Roster.countDocuments({
        status: "draft"
      }),

      Roster.countDocuments({
        status: "validated"
      }),

      Roster.countDocuments({
        status: "published"
      }),

      Leave.countDocuments({
        status: "pending"
      }),

      RosterEntry.countDocuments({
        roster: { $in: publishedRosterIds },
        date: {
          $gte: todayStart,
          $lt: tomorrow
        },
        status: "scheduled"
      }),

      RosterEntry.countDocuments({
        roster: { $in: publishedRosterIds },
        date: {
          $gte: todayStart,
          $lt: tomorrow
        },
        status: "weekly_off"
      }),

      RosterEntry.countDocuments({
        roster: { $in: publishedRosterIds },
        date: {
          $gte: todayStart,
          $lt: tomorrow
        },
        status: "leave"
      }),

      RosterEntry.countDocuments({
        roster: { $in: publishedRosterIds },
        date: {
          $gte: todayStart,
          $lt: tomorrow
        },
        status: "holiday"
      })

    ]);

    return res.status(200).json({
      success: true,
      message: "Dashboard summary fetched successfully.",

      data: {
        employees: {
          total: totalEmployees,
          active: activeEmployees,
          inactive: inactiveEmployees
        },

        operations: {
          activeAssignments,
          totalBrands,
          totalProcesses,
          totalPods
        },

        rosters: {
          total: totalRosters,
          draft: draftRosters,
          validated: validatedRosters,
          published: publishedRosterCount
        },

        leaves: {
          pending: pendingLeaves
        },

        today: {
          scheduled: todayScheduled,
          weeklyOff: todayWeeklyOff,
          onLeave: todayOnLeave,
          holidays: todayHolidays
        }
      }
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// GET MONTHLY ROSTER STATISTICS
const getMonthlyRosterStats = async (req, res) => {
  try {
    const currentDate = new Date();

    const month = req.query.month
      ? Number(req.query.month)
      : currentDate.getUTCMonth() + 1;

    const year = req.query.year
      ? Number(req.query.year)
      : currentDate.getUTCFullYear();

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

    const startDate = new Date(Date.UTC(
      year,
      month - 1,
      1
    ));

    const endDate = new Date(Date.UTC(
      year,
      month,
      1
    ));

    const rosters = await Roster.find({
      month,
      year
    }).select("_id name status");

    const rosterIds = rosters.map(roster => roster._id);

    const [
      entryStats,
      totalEntries,
      uniqueEmployees
    ] = await Promise.all([

      RosterEntry.aggregate([
        {
          $match: {
            roster: { $in: rosterIds },
            date: {
              $gte: startDate,
              $lt: endDate
            }
          }
        },
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 }
          }
        }
      ]),

      RosterEntry.countDocuments({
        roster: { $in: rosterIds },
        date: {
          $gte: startDate,
          $lt: endDate
        }
      }),

      RosterEntry.distinct("employee", {
        roster: { $in: rosterIds },
        date: {
          $gte: startDate,
          $lt: endDate
        },
        status: "scheduled"
      })

    ]);

    const statusCounts = {
      scheduled: 0,
      weekly_off: 0,
      leave: 0,
      holiday: 0
    };

    entryStats.forEach(item => {
      if (Object.prototype.hasOwnProperty.call(
        statusCounts,
        item._id
      )) {
        statusCounts[item._id] = item.count;
      }
    });

    const rosterStatusCounts = {
      draft: rosters.filter(r => r.status === "draft").length,
      validated: rosters.filter(r => r.status === "validated").length,
      published: rosters.filter(r => r.status === "published").length
    };

    return res.status(200).json({
      success: true,
      message: "Monthly roster statistics fetched successfully.",

      data: {
        month,
        year,

        rosters: {
          total: rosters.length,
          ...rosterStatusCounts
        },

        entries: {
          total: totalEntries,
          ...statusCounts
        },

        uniqueScheduledEmployees: uniqueEmployees.length
      }
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


module.exports = {
  getDashboardSummary,
  getMonthlyRosterStats
};
