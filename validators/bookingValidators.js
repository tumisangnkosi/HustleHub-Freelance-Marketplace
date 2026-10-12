
const { body } = require("express-validator");

// Validate the request when a client books a gig.
const createBookingRules = [
    body("gigId")
        .isString()
        .withMessage("Gig ID must be a string.")
        .bail()
        .isMongoId()
        .withMessage("A valid gig ID is required.")
];

module.exports = {
    createBookingRules
};
