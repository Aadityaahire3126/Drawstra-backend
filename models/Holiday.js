
const mongoose = require("mongoose");

const holidaySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    date: {
      type: Date,
      required: true
    },

    holidayType: {
      type: String,
      enum: ["public", "company", "regional"],
      default: "public"
    },

    appliesTo: {
      type: String,
      enum: ["all", "brand", "process"],
      default: "all"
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

    description: {
      type: String,
      trim: true
    },

    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

// Validate scope of holiday
holidaySchema.pre("validate", function () {
  if (this.appliesTo === "all") {
    this.brand = null;
    this.process = null;
  }

  if (this.appliesTo === "brand") {
    this.process = null;

    if (!this.brand) {
      this.invalidate("brand", "Brand is required for brand-specific holidays.");
    }
  }

  if (this.appliesTo === "process") {
    if (!this.brand || !this.process) {
      this.invalidate(
        "process",
        "Brand and process are required for process-specific holidays."
      );
    }
  }
});

module.exports = mongoose.model("Holiday", holidaySchema);
