
const Pod = require("../models/Pod");
const Employee = require("../models/Employee");

// Create Pod
const createPod = async (req, res) => {
  try {
    const { podId, name, description, podLead } = req.body;

    if (!podId || !name) {
      return res.status(400).json({
        success: false,
        message: "Pod ID and Pod Name are required"
      });
    }

    const existingPod = await Pod.findOne({
      podId: podId.toUpperCase()
    });

    if (existingPod) {
      return res.status(409).json({
        success: false,
        message: "Pod ID already exists"
      });
    }

    if (podLead) {
      const employee = await Employee.findById(podLead);

      if (!employee || !employee.isActive) {
        return res.status(404).json({
          success: false,
          message: "Active Pod Lead employee not found"
        });
      }
    }

    const pod = await Pod.create({
      podId,
      name,
      description,
      podLead: podLead || null
    });

    return res.status(201).json({
      success: true,
      message: "Pod created successfully",
      pod
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get All Pods
const getPods = async (req, res) => {
  try {
    const { search, isActive } = req.query;

    const filter = {};

    if (search) {
      filter.$or = [
        { podId: { $regex: search, $options: "i" } },
        { name: { $regex: search, $options: "i" } }
      ];
    }

    if (isActive !== undefined) {
      filter.isActive = isActive === "true";
    }

    const pods = await Pod.find(filter)
      .populate("podLead", "name employeeId email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: pods.length,
      pods
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get Single Pod
const getPodById = async (req, res) => {
  try {
    const pod = await Pod.findById(req.params.id)
      .populate("podLead", "name employeeId email");

    if (!pod) {
      return res.status(404).json({
        success: false,
        message: "Pod not found"
      });
    }

    return res.status(200).json({
      success: true,
      pod
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: "Invalid Pod ID"
    });
  }
};

// Update Pod
const updatePod = async (req, res) => {
  try {
    const { name, description, podLead, isActive } = req.body;

    const updates = {};

    if (name !== undefined) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (isActive !== undefined) updates.isActive = isActive;

    if (podLead !== undefined) {
      if (podLead !== null && podLead !== "") {
        const employee = await Employee.findById(podLead);

        if (!employee || !employee.isActive) {
          return res.status(404).json({
            success: false,
            message: "Active Pod Lead employee not found"
          });
        }

        updates.podLead = podLead;
      } else {
        updates.podLead = null;
      }
    }

    const pod = await Pod.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    ).populate("podLead", "name employeeId email");

    if (!pod) {
      return res.status(404).json({
        success: false,
        message: "Pod not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Pod updated successfully",
      pod
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// Soft Delete Pod
const deletePod = async (req, res) => {
  try {
    const pod = await Pod.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!pod) {
      return res.status(404).json({
        success: false,
        message: "Pod not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Pod deactivated successfully"
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

module.exports = {
  createPod,
  getPods,
  getPodById,
  updatePod,
  deletePod
};
