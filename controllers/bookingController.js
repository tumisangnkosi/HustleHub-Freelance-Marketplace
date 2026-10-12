
const mongoose = require("mongoose");

const Booking = require("../models/Booking");
const Transaction = require("../models/Transaction");
const Gig = require("../models/Gig");

const AppError = require("../utils/AppError");
const logger = require("../utils/logger");

/**
 * POST /api/bookings
 * Allows an authenticated client to book a gig.
 * Creates a booking and simulated transaction together.
 */
const createBooking = async (req, res, next) => {
    try {
        // Step 1: Get the gig ID from the request.
        const { gigId } = req.body;

        // Step 2: Validate the gig ID.
        if (
            typeof gigId !== "string" ||
            !mongoose.isValidObjectId(gigId)
        ) {
            return next(
                new AppError("Invalid gig ID.", 400)
            );
        }

        // Step 3: Find the gig in MongoDB.
        const gig = await Gig.findById(gigId);

        if (!gig) {
            return next(
                new AppError("Gig not found.", 404)
            );
        }

        // Step 4: Prevent self-booking.
        if (
            gig.freelancer.toString() === req.user.id
        ) {
            return next(
                new AppError(
                    "You cannot book your own gig.",
                    403
                )
            );
        }

        // Step 5: Use trusted values.
        const clientId = req.user.id;
        const freelancerId = gig.freelancer;
        const amount = gig.price;

        // Step 6: Start a MongoDB session.
        const session = await mongoose.startSession();

        let booking;
        let transaction;

        try {
            // Both records must succeed together.
            await session.withTransaction(async () => {

                const bookings = await Booking.create(
                    [{
                        gig: gig._id,
                        client: clientId,
                        freelancer: freelancerId,
                        amount,
                        status: "pending"
                    }],
                    { session }
                );

                booking = bookings[0];

                const transactions =
                    await Transaction.create(
                        [{
                            booking: booking._id,
                            client: clientId,
                            freelancer: freelancerId,
                            amount,
                            status: "completed",
                            paymentMethod: "simulated"
                        }],
                        { session }
                    );

                transaction = transactions[0];
            });
        } finally {
            await session.endSession();
        }

        // Step 7: Log the successful operation.
        logger.info("Booking created", {
            bookingId: booking._id.toString(),
            clientId,
            freelancerId: freelancerId.toString()
        });

        // Step 8: Send confirmation to the client.
        return res.status(201).json({
            success: true,
            message: "Booking created successfully.",
            data: {
                booking,
                transaction
            }
        });

    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/bookings/my
 * Returns bookings associated with the logged-in user.
 *
 * Clients see bookings they created.
 * Freelancers see bookings for their gigs.
 */
const getMyBookings = async (req, res, next) => {
    try {
        // Step 1: Identify the authenticated user.
        const userId = req.user.id;
        const userRole = req.user.role;

        // Step 2: Apply role-based filtering.
        const filter = {};

        if (userRole === "client") {
            filter.client = userId;
        } else if (userRole === "freelancer") {
            filter.freelancer = userId;
        } else {
            return next(
                new AppError("Access denied.", 403)
            );
        }

        // Step 3: Retrieve only this user's bookings.
        const bookings = await Booking.find(filter)
            .populate(
                "gig",
                "title category price deliveryDays"
            )
            .populate(
                "client",
                "fullName"
            )
            .populate(
                "freelancer",
                "fullName"
            )
            .sort({ createdAt: -1 });

        // Step 4: Return the booking history.
        return res.status(200).json({
            success: true,
            message: "Booking history retrieved successfully.",
            data: {
                bookings,
                total: bookings.length
            }
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    createBooking,
    getMyBookings
};
