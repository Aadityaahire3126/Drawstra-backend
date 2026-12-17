
const mongoose = require("mongoose");

const rosterEntrySchema = new mongoose.Schema(
  {
    roster: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Roster",
      required: true
    },

    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: true
    },

    assignment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Assignment",
      default: null
    },

    brand: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Brand",
      default: null
    },

    process: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Process",
      default: null
    },

    date: {
      type: Date,
      required: true
    },

    status: {
      type: String,
      enum: ["scheduled", "weekly_off", "leave", "holiday"],
      default: "scheduled"
    },

    shift: {
      type: String,
      trim: true,
      default: "General"
    },

    source: {
      type: String,
      enum: ["automatic", "manual"],
      default: "automatic"
    },

    notes: {
      type: String,
      trim: true
    }
  },
  { timestamps: true }
);

rosterEntrySchema.index({
  roster: 1,
  date: 1,
  employee: 1
});

module.exports = mongoose.model("RosterEntry", rosterEntrySchema);
