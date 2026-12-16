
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
          return days.length > 0;
        },
        message: "At least one operating day is required."
      }
    },

    closedOnPublicHolidays: {
      type: Boolean,
      default: true
    },

    minimumStaffing: [
      {
        day: {
          type: String,
          enum: [
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday",
            "Saturday",
            "Sunday"
          ],
          required: true
        },

        minEmployees: {
          type: Number,
          required: true,
          min: 1
        }
      }
    ],

    effectiveFrom: {
      type: Date,
      default: Date.now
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

// One active working rule per process
workingRuleSchema.index(
  { process: 1 },
  {
    unique: true,
    partialFilterExpression: { isActive: true }
  }
);

module.exports = mongoose.model("WorkingRule", workingRuleSchema);
