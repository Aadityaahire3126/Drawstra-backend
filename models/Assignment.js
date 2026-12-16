
const mongoose = require("mongoose");

const assignmentSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: true
    },

    brand: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Brand",
      required: true
    },

    process: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Process",
      required: true
    },

    assignedFrom: {
      type: Date,
      default: Date.now
    },

    assignedTo: {
      type: Date,
      default: null
    },

    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

// Prevent duplicate active assignments
assignmentSchema.index(
  { employee: 1, brand: 1, process: 1 },
  {
    unique: true,
    partialFilterExpression: { isActive: true }
  }
);

module.exports = mongoose.model("Assignment", assignmentSchema);
