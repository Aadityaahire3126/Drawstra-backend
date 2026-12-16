
const Assignment = require("../models/Assignment");
const Employee = require("../models/Employee");
const Brand = require("../models/Brand");
const Process = require("../models/Process");
const mongoose = require("mongoose");

// Create Assignment
const createAssignment = async (req, res) => {
  try {
    const { employee, brand, process, assignedFrom, assignedTo } = req.body;

    if (!employee || !brand || !process) {
      return res.status(400).json({
        success: false,
        message: "Employee, Brand and Process are required"
      });
    }

    // Validate Employee
    const existingEmployee = await Employee.findById(employee);

    if (!existingEmployee || !existingEmployee.isActive) {
      return res.status(404).json({
        success: false,
        message: "Active Employee not found"
      });
    }

    // Validate Brand
    const existingBrand = await Brand.findById(brand);

    if (!existingBrand || !existingBrand.isActive) {
      return res.status(404).json({
        success: false,
        message: "Active Brand not found"
      });
    }

    // Validate Process
    const existingProcess = await Process.findById(process);

    if (!existingProcess || !existingProcess.isActive) {
      return res.status(404).json({
        success: false,
        message: "Active Process not found"
      });
    }

    // Process must belong to the selected Brand
    if (existingProcess.brand.toString() !== brand) {
      return res.status(400).json({
        success: false,
        message: "Selected Process does not belong to this Brand"
      });
    }

    // Check duplicate active assignment
    const duplicate = await Assignment.findOne({
      employee,
      brand,
      process,
      isActive: true
    });

    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: "This active assignment already exists"
      });
    }

    const assignment = await Assignment.create({
      employee,
      brand,
      process,
      assignedFrom: assignedFrom || Date.now(),
      assignedTo: assignedTo || null
    });

    return res.status(201).json({
      success: true,
      message: "Assignment created successfully",
      assignment
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get All Assignments
const getAssignments = async (req, res) => {
  try {
    const { employee, brand, process, isActive } = req.query;

    const filter = {};

    if (employee) filter.employee = employee;
    if (brand) filter.brand = brand;
    if (process) filter.process = process;

    if (isActive !== undefined) {
      filter.isActive = isActive === "true";
    }

    const assignments = await Assignment.find(filter)
      .populate("employee", "employeeId name email designation")
      .populate("brand", "brandId name")
      .populate("process", "processId name")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: assignments.length,
      assignments
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get Single Assignment
const getAssignmentById = async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id)
      .populate("employee", "employeeId name email designation")
      .populate("brand", "brandId name")
      .populate("process", "processId name");

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Assignment not found"
      });
    }

    return res.status(200).json({
      success: true,
      assignment
    });

  } catch (error) {
    return res.status(400).json({
      success: false,
      message: "Invalid Assignment ID"
    });
  }
};

// Update Assignment
const updateAssignment = async (req, res) => {
  try {
    const { employee, brand, process, assignedFrom, assignedTo } = req.body;

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Assignment ID"
      });
    }

    const assignment = await Assignment.findById(req.params.id);

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Assignment not found"
      });
    }

    const newEmployee = employee || assignment.employee.toString();
    const newBrand = brand || assignment.brand.toString();
    const newProcess = process || assignment.process.toString();

    const [employeeDoc, brandDoc, processDoc] = await Promise.all([
      Employee.findById(newEmployee),
      Brand.findById(newBrand),
      Process.findById(newProcess)
    ]);

    if (!employeeDoc || !employeeDoc.isActive) {
      return res.status(404).json({
        success: false,
        message: "Active Employee not found"
      });
    }

    if (!brandDoc || !brandDoc.isActive) {
      return res.status(404).json({
        success: false,
        message: "Active Brand not found"
      });
    }

    if (!processDoc || !processDoc.isActive) {
      return res.status(404).json({
        success: false,
        message: "Active Process not found"
      });
    }

    if (processDoc.brand.toString() !== newBrand) {
      return res.status(400).json({
        success: false,
        message: "Selected Process does not belong to this Brand"
      });
    }

    const duplicate = await Assignment.findOne({
      _id: { $ne: assignment._id },
      employee: newEmployee,
      brand: newBrand,
      process: newProcess,
      isActive: true
    });

    if (duplicate && assignment.isActive) {
      return res.status(409).json({
        success: false,
        message: "This active assignment already exists"
      });
    }

    assignment.employee = newEmployee;
    assignment.brand = newBrand;
    assignment.process = newProcess;

    if (assignedFrom !== undefined) {
      assignment.assignedFrom = assignedFrom;
    }

    if (assignedTo !== undefined) {
      assignment.assignedTo = assignedTo || null;
    }

    await assignment.save();

    await assignment.populate([
      { path: "employee", select: "employeeId name email designation" },
      { path: "brand", select: "brandId name" },
      { path: "process", select: "processId name" }
    ]);

    return res.status(200).json({
      success: true,
      message: "Assignment updated successfully",
      assignment
    });

  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// Deactivate Assignment
const deleteAssignment = async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id);

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Assignment not found"
      });
    }

    assignment.isActive = false;
    assignment.assignedTo = new Date();

    await assignment.save();

    return res.status(200).json({
      success: true,
      message: "Assignment deactivated successfully"
    });

  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

module.exports = {
  createAssignment,
  getAssignments,
  getAssignmentById,
  updateAssignment,
  deleteAssignment
};
