
const Leave = require("../models/Leave");
const Employee = require("../models/Employee");
const mongoose = require("mongoose");

// CREATE LEAVE
const createLeave = async (req, res) => {
  try {
    const {
      employee,
      leaveType,
      startDate,
      endDate,
      reason
    } = req.body;

    if (!employee || !leaveType || !startDate || !endDate || !reason) {
      return res.status(400).json({
        success: false,
        message: "All required fields must be provided."
      });
    }

    if (!mongoose.Types.ObjectId.isValid(employee)) {
      return res.status(400).json({
        success: false,
        message: "Invalid employee ID."
      });
    }

    const existingEmployee = await Employee.findOne({
      _id: employee,
      isActive: true
    });

    if (!existingEmployee) {
      return res.status(404).json({
        success: false,
        message: "Active employee not found."
      });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime()) ||
      end < start
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid leave date range."
      });
    }

    // Check overlapping pending or approved leaves
    const overlappingLeave = await Leave.findOne({
      employee,
      status: { $in: ["pending", "approved"] },
      startDate: { $lte: end },
      endDate: { $gte: start }
    });

    if (overlappingLeave) {
      return res.status(409).json({
        success: false,
        message: "An overlapping pending or approved leave already exists."
      });
    }

    const leave = await Leave.create({
      employee,
      leaveType,
      startDate: start,
      endDate: end,
      reason
    });

    return res.status(201).json({
      success: true,
      message: "Leave request created successfully.",
      data: leave
    });

  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};


// GET ALL LEAVES
const getLeaves = async (req, res) => {
  try {
    const { employee, status, leaveType } = req.query;

    const filter = {};

    if (employee) {
      if (!mongoose.Types.ObjectId.isValid(employee)) {
        return res.status(400).json({
          success: false,
          message: "Invalid employee ID."
        });
      }
      filter.employee = employee;
    }

    if (status) filter.status = status;
    if (leaveType) filter.leaveType = leaveType;

    const leaves = await Leave.find(filter)
      .populate("employee", "employeeId name email designation")
      .populate("reviewedBy", "name email")
      .sort({ startDate: -1 });

    return res.status(200).json({
      success: true,
      count: leaves.length,
      data: leaves
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// GET LEAVE BY ID
const getLeaveById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid leave ID."
      });
    }

    const leave = await Leave.findById(id)
      .populate("employee", "employeeId name email designation")
      .populate("reviewedBy", "name email");

    if (!leave) {
      return res.status(404).json({
        success: false,
        message: "Leave request not found."
      });
    }

    return res.status(200).json({
      success: true,
      data: leave
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// UPDATE PENDING LEAVE
const updateLeave = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid leave ID."
      });
    }

    const leave = await Leave.findById(id);

    if (!leave) {
      return res.status(404).json({
        success: false,
        message: "Leave request not found."
      });
    }

    if (leave.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: "Only pending leaves can be updated."
      });
    }

    const employee = req.body.employee ?? leave.employee.toString();
    const startDate = req.body.startDate ?? leave.startDate;
    const endDate = req.body.endDate ?? leave.endDate;

    if (!mongoose.Types.ObjectId.isValid(employee)) {
      return res.status(400).json({
        success: false,
        message: "Invalid employee ID."
      });
    }

    const existingEmployee = await Employee.findOne({
      _id: employee,
      isActive: true
    });

    if (!existingEmployee) {
      return res.status(404).json({
        success: false,
        message: "Active employee not found."
      });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime()) ||
      end < start
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid leave date range."
      });
    }

    const overlappingLeave = await Leave.findOne({
      _id: { $ne: id },
      employee,
      status: { $in: ["pending", "approved"] },
      startDate: { $lte: end },
      endDate: { $gte: start }
    });

    if (overlappingLeave) {
      return res.status(409).json({
        success: false,
        message: "An overlapping pending or approved leave already exists."
      });
    }

    if (req.body.employee !== undefined) leave.employee = employee;
    if (req.body.leaveType !== undefined) leave.leaveType = req.body.leaveType;
    if (req.body.startDate !== undefined) leave.startDate = start;
    if (req.body.endDate !== undefined) leave.endDate = end;
    if (req.body.reason !== undefined) leave.reason = req.body.reason;

    await leave.save();

    return res.status(200).json({
      success: true,
      message: "Leave request updated successfully.",
      data: leave
    });

  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};


// APPROVE OR REJECT LEAVE
const reviewLeave = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid leave ID."
      });
    }

    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be approved or rejected."
      });
    }

    const leave = await Leave.findById(id);

    if (!leave) {
      return res.status(404).json({
        success: false,
        message: "Leave request not found."
      });
    }

    if (leave.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: "Only pending leaves can be reviewed."
      });
    }

    if (status === "approved") {
      const overlappingLeave = await Leave.findOne({
        _id: { $ne: id },
        employee: leave.employee,
        status: "approved",
        startDate: { $lte: leave.endDate },
        endDate: { $gte: leave.startDate }
      });

      if (overlappingLeave) {
        return res.status(409).json({
          success: false,
          message: "An approved leave already overlaps this date range."
        });
      }
    }

    leave.status = status;
    leave.reviewedBy = req.user._id;
    leave.reviewedAt = new Date();

    await leave.save();

    return res.status(200).json({
      success: true,
      message: `Leave ${status} successfully.`,
      data: leave
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// DELETE PENDING LEAVE
const deleteLeave = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid leave ID."
      });
    }

    const leave = await Leave.findById(id);

    if (!leave) {
      return res.status(404).json({
        success: false,
        message: "Leave request not found."
      });
    }

    if (leave.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: "Only pending leaves can be deleted."
      });
    }

    await leave.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Leave request deleted successfully."
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


module.exports = {
  createLeave,
  getLeaves,
  getLeaveById,
  updateLeave,
  reviewLeave,
  deleteLeave
};
