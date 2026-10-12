
const express = require("express");
const rateLimit = require("express-rate-limit");

const {
    createBooking,
    getMyBookings,
    updateBookingStatus
} = require("../controllers/bookingController");

const authMiddleware = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const validate = require("../middleware/validate");

const {
    createBookingRules,
     bookingIdRule,
    updateBookingStatusRules
} = require("../validators/bookingValidators");

const router = express.Router();

// Limit booking requests to prevent abuse.
const bookingRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    
     // Use a higher limit only during automated tests.
    // Production remains limited to 10 requests.
    limit: process.env.NODE_ENV === "test" ? 1000 : 10,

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

/**
 * PATCH /api/bookings/:id/status
 * Clients can cancel their pending bookings.
 * Freelancers can confirm and complete their bookings.
 */
router.patch(
    "/:id/status",
    authMiddleware,
    authorizeRoles("client", "freelancer"),
    bookingRateLimiter,
    validate([
        ...bookingIdRule,
        ...updateBookingStatusRules
    ]),
    updateBookingStatus
);

module.exports = router;
