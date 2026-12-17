
const mongoose = require("mongoose");

const rosterSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true
    },

    month: {
      type: Number,
      required: true,
      min: 1,
      max: 12
    },

    year: {
      type: Number,
      required: true,
      min: 2026
    },

    status: {
      type: String,
      enum: ["draft", "validated", "published"],
      default: "draft"
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    publishedAt: {
      type: Date,
      default: null
    },

    notes: {
      type: String,
      trim: true
    }
  },
  { timestamps: true }
);

// One roster per month and year
rosterSchema.index(
  { month: 1, year: 1 },
  { unique: true }
);

module.exports = mongoose.model("Roster", rosterSchema);
