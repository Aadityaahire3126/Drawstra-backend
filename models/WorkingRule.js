
const mongoose = require("mongoose");

const workingRuleSchema = new mongoose.Schema(
  {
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

    operatingDays: {
      type: [
        {
          type: String,
          enum: [
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday",
            "Saturday",
            "Sunday"
          ]
        }
      ],
      required: true,
      validate: {
        validator: function (days) {
          return Array.isArray(days) &&
            days.length > 0 &&
            new Set(days).size === days.length;
        },
        message: "At least one unique operating day is required."
      }
    },

    closedOnPublicHolidays: {
      type: Boolean,
      default: true
    },

    effectiveFrom: {
      type: Date,
      default: Date.now,
      required: true
    },

    effectiveTo: {
      type: Date,
      default: null
    },

    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

// One active working rule per Brand + Process
workingRuleSchema.index(
  { brand: 1, process: 1 },
  {
    unique: true,
    partialFilterExpression: { isActive: true }
  }
);

module.exports = mongoose.model("WorkingRule", workingRuleSchema);
