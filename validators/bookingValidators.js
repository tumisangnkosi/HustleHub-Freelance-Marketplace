
const { body, param } = require("express-validator");

// Validate the request when a client books a gig.
const createBookingRules = [
    body("gigId")
        .isString()
        .withMessage("Gig ID must be a string.")
        .bail()
        .isMongoId()
        .withMessage("A valid gig ID is required.")
];

// Validate the booking ID in the URL.
const bookingIdRule = [
    param("id")
        .isMongoId()
        .withMessage("A valid booking ID is required.")
];

// Validate the requested booking status.
const updateBookingStatusRules = [
    body("status")
        .isString()
        .withMessage("Status must be a string.")
        .bail()
        .isIn(["confirmed", "completed", "cancelled"])
        .withMessage("Invalid booking status.")
];

module.exports = {
    createBookingRules,
     bookingIdRule,
    updateBookingStatusRules
};
