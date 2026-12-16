
const Brand = require("../models/Brand");

// Create Brand
const createBrand = async (req, res) => {
  try {
    const { brandId, name, description } = req.body;

    if (!brandId || !name) {
      return res.status(400).json({
        success: false,
        message: "Brand ID and Brand Name are required"
      });
    }

    const existingBrand = await Brand.findOne({
      brandId: brandId.toUpperCase()
    });

    if (existingBrand) {
      return res.status(409).json({
        success: false,
        message: "Brand ID already exists"
      });
    }

    const brand = await Brand.create({
      brandId,
      name,
      description
    });

    return res.status(201).json({
      success: true,
      message: "Brand created successfully",
      brand
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get All Brands
const getBrands = async (req, res) => {
  try {
    const { search, isActive } = req.query;

    const filter = {};

    if (search) {
      filter.$or = [
        { brandId: { $regex: search, $options: "i" } },
        { name: { $regex: search, $options: "i" } }
      ];
    }

    if (isActive !== undefined) {
      filter.isActive = isActive === "true";
    }

    const brands = await Brand.find(filter)
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: brands.length,
      brands
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get Single Brand
const getBrandById = async (req, res) => {
  try {
    const brand = await Brand.findById(req.params.id);

    if (!brand) {
      return res.status(404).json({
        success: false,
        message: "Brand not found"
      });
    }

    return res.status(200).json({
      success: true,
      brand
    });

  } catch (error) {
    return res.status(400).json({
      success: false,
      message: "Invalid Brand ID"
    });
  }
};

// Update Brand
const updateBrand = async (req, res) => {
  try {
    const { name, description, isActive } = req.body;

    const updates = {};

    if (name !== undefined) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (isActive !== undefined) updates.isActive = isActive;

    const brand = await Brand.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    );

    if (!brand) {
      return res.status(404).json({
        success: false,
        message: "Brand not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Brand updated successfully",
      brand
    });

  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// Soft Delete Brand
const deleteBrand = async (req, res) => {
  try {
    const brand = await Brand.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!brand) {
      return res.status(404).json({
        success: false,
        message: "Brand not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Brand deactivated successfully"
    });

  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

module.exports = {
  createBrand,
  getBrands,
  getBrandById,
  updateBrand,
  deleteBrand
};
