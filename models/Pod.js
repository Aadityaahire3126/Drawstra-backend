
const mongoose = require("mongoose");

const podSchema = new mongoose.Schema(
  {
    podId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true
    },

    name: {
      type: String,
      required: true,
      trim: true
    },

    description: {
      type: String,
      trim: true
    },

    podLead: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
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

module.exports = mongoose.model("Pod", podSchema);
