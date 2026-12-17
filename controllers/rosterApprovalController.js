
const mongoose = require("mongoose");

const Roster = require("../models/Roster");

const {
  validateRoster
} = require("../services/rosterValidator");

const {
  detectRosterConflicts
} = require("../services/conflictDetector");


// VALIDATE AND APPROVE ROSTER
const validateAndApproveRoster = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid roster ID."
      });
    }

    const roster = await Roster.findById(id);

    if (!roster) {
      return res.status(404).json({
        success: false,
        message: "Roster not found."
      });
    }

    if (roster.status !== "draft") {
      return res.status(400).json({
        success: false,
        message: "Only draft rosters can be validated."
      });
    }

    // Run roster validation
    const validationResult = await validateRoster(id);

    // Detect roster conflicts
    const conflictResult = await detectRosterConflicts(id);

    const hasValidationErrors =
      validationResult.valid === false ||
      (validationResult.errors &&
        validationResult.errors.length > 0);

    const hasConflicts =
      conflictResult.totalConflicts > 0 ||
      (conflictResult.conflicts &&
        conflictResult.conflicts.length > 0);

    if (hasValidationErrors || hasConflicts) {
      return res.status(422).json({
        success: false,
        message: "Roster validation failed. Fix errors before approval.",
        data: {
          validation: validationResult,
          conflicts: conflictResult
        }
      });
    }

    // Mark roster as validated
    roster.status = "validated";
    await roster.save();

    return res.status(200).json({
      success: true,
      message: "Roster validated successfully. It is ready for publishing.",
      data: {
        roster,
        validation: validationResult,
        conflicts: conflictResult
      }
    });

  } catch (error) {
    const statusCode =
      error.message === "Roster not found." ? 404 :
      error.message === "Invalid roster ID." ? 400 : 500;

    return res.status(statusCode).json({
      success: false,
      message: error.message
    });
  }
};


// PUBLISH ROSTER
const publishRoster = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid roster ID."
      });
    }

    const roster = await Roster.findById(id);

    if (!roster) {
      return res.status(404).json({
        success: false,
        message: "Roster not found."
      });
    }

    if (roster.status !== "validated") {
      return res.status(400).json({
        success: false,
        message: "Only validated rosters can be published."
      });
    }

    // Revalidate before publishing
    const validationResult = await validateRoster(id);
    const conflictResult = await detectRosterConflicts(id);

    const hasValidationErrors =
      validationResult.valid === false ||
      (validationResult.errors &&
        validationResult.errors.length > 0);

    const hasConflicts =
      conflictResult.totalConflicts > 0 ||
      (conflictResult.conflicts &&
        conflictResult.conflicts.length > 0);

    if (hasValidationErrors || hasConflicts) {
      // Return roster to draft if problems are found
      roster.status = "draft";
      await roster.save();

      return res.status(422).json({
        success: false,
        message: "Publishing blocked. Roster has validation errors or conflicts.",
        data: {
          validation: validationResult,
          conflicts: conflictResult,
          rosterStatus: "draft"
        }
      });
    }

    // Publish roster
    roster.status = "published";
    roster.publishedAt = new Date();

    await roster.save();

    return res.status(200).json({
      success: true,
      message: "Roster published successfully.",
      data: roster
    });

  } catch (error) {
    const statusCode =
      error.message === "Roster not found." ? 404 :
      error.message === "Invalid roster ID." ? 400 : 500;

    return res.status(statusCode).json({
      success: false,
      message: error.message
    });
  }
};


module.exports = {
  validateAndApproveRoster,
  publishRoster
};
