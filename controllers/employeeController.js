
const Employee = require("../models/Employee");

// CREATE EMPLOYEE
const createEmployee = async (req, res) => {
  try {
    const {
      employeeId,
      name,
      email,
      phone,
      designation,
      pod,
      joiningDate,
      weeklyOffs
    } = req.body;

    if (!employeeId || !name || !email || !designation) {
      return res.status(400).json({
        success: false,
        message: "Employee ID, name, email and designation are required"
      });
    }

    const existingEmployee = await Employee.findOne({
      $or: [
        { employeeId: employeeId.toUpperCase().trim() },
        { email: email.toLowerCase().trim() }
      ]
    });

    if (existingEmployee) {
      return res.status(409).json({
        success: false,
        message: "Employee ID or email already exists"
      });
    }

    const employee = await Employee.create({
      employeeId,
      name,
      email,
      phone,
      designation,
      pod,
      joiningDate,
      weeklyOffs
    });

    res.status(201).json({
      success: true,
      message: "Employee created successfully",
      employee
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// GET ALL EMPLOYEES
const getEmployees = async (req, res) => {
  try {
    const { search, isActive } = req.query;

    const filter = {};

    if (isActive !== undefined) {
      filter.isActive = isActive === "true";
    }

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { employeeId: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } }
      ];
    }

    const employees = await Employee.find(filter)
      .populate("pod", "name")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: employees.length,
      employees
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// GET SINGLE EMPLOYEE
const getEmployeeById = async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id)
      .populate("pod", "name");

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found"
      });
    }

    res.status(200).json({
      success: true,
      employee
    });

  } catch (error) {
    res.status(400).json({
      success: false,
      message: "Invalid employee ID"
    });
  }
};

// UPDATE EMPLOYEE
const updateEmployee = async (req, res) => {
  try {
    const allowedFields = [
      "name",
      "email",
      "phone",
      "designation",
      "pod",
      "joiningDate",
      "weeklyOffs",
      "isActive"
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (updates.email) {
      updates.email = updates.email.toLowerCase().trim();
    }

    const employee = await Employee.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    ).populate("pod", "name");

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Employee updated successfully",
      employee
    });

  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// SOFT DELETE EMPLOYEE
const deleteEmployee = async (req, res) => {
  try {
    const employee = await Employee.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Employee deactivated successfully"
    });

  } catch (error) {
    res.status(400).json({
      success: false,
      message: "Invalid employee ID"
    });
  }
};

module.exports = {
  createEmployee,
  getEmployees,
  getEmployeeById,
  updateEmployee,
  deleteEmployee
};
