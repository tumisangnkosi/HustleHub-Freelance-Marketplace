
const express = require("express");
const rateLimit = require("express-rate-limit");

const {
    createBooking,
    getMyBookings
} = require("../controllers/bookingController");

const authMiddleware = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const validate = require("../middleware/validate");

const {
    createBookingRules
} = require("../validators/bookingValidators");

const router = express.Router();

// Limit booking requests to prevent abuse.
const bookingRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many booking requests. Please try again later."
    }
});

/**
 * POST /api/bookings
 * Only authenticated clients can create bookings.
 */
router.post(
    "/",
    authMiddleware,
    authorizeRoles("client"),
    bookingRateLimiter,
    validate(createBookingRules),
    createBooking
);
/**
 * GET /api/bookings/my
 * Clients and freelancers can view their own bookings.
 */
router.get(
    "/my",
    authMiddleware,
    authorizeRoles("client", "freelancer"),
    getMyBookings
);
module.exports = router;
