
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
            logger.warn("Booking rejected: gig not found", {
                gigId,
                clientId: req.user.id,
                ip: req.ip
            });

            return next(
                new AppError("Gig not found.", 404)
            );
        }

        // Step 4: Prevent self-booking.
        if (
            gig.freelancer.toString() === req.user.id
        ) {
            logger.warn("Booking rejected: self-booking attempt", {
                gigId,
                userId: req.user.id,
                ip: req.ip
            });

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

        // Step 7: Log the successful operations.
        logger.info("Booking created", {
            bookingId: booking._id.toString(),
            gigId: gig._id.toString(),
            clientId,
            freelancerId: freelancerId.toString(),
            amount
        });

        // Every financial record is logged so that money movements
        // can be audited later.
        logger.info("Transaction recorded", {
            transactionId: transaction._id.toString(),
            bookingId: booking._id.toString(),
            clientId,
            freelancerId: freelancerId.toString(),
            amount,
            status: transaction.status,
            paymentMethod: transaction.paymentMethod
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

/**
 * PATCH /api/bookings/:id/status
 * Allows authorised users to update booking status.
 */
const updateBookingStatus = async (req, res, next) => {
    try {
        // Step 1: Get the booking ID and requested status.
        const { id } = req.params;
        const { status } = req.body;

        const userId = req.user.id;
        const userRole = req.user.role;

        // Step 2: Validate the booking ID.
        if (!mongoose.isValidObjectId(id)) {
            return next(
                new AppError("Invalid booking ID.", 400)
            );
        }

        // Step 3: Check the requested status.
        const allowedStatuses = [
            "confirmed",
            "completed",
            "cancelled"
        ];

        if (!allowedStatuses.includes(status)) {
            return next(
                new AppError("Invalid booking status.", 400)
            );
        }

        // Step 4: Start a MongoDB transaction.
        const session = await mongoose.startSession();

        let updatedBooking;
        let refundedTransactionAmount = null;

        try {
            await session.withTransaction(async () => {

                // Find the booking inside the transaction.
                const booking = await Booking.findById(id)
                    .session(session);

                if (!booking) {
                    throw new AppError(
                        "Booking not found.",
                        404
                    );
                }

                // Step 5: Check ownership.
                const isClient =
                    userRole === "client" &&
                    booking.client.toString() === userId;

                const isFreelancer =
                    userRole === "freelancer" &&
                    booking.freelancer.toString() === userId;

                if (!isClient && !isFreelancer) {
                    logger.warn("Unauthorised booking update attempt", {
                        bookingId: id,
                        attemptedBy: userId,
                        role: userRole,
                        ip: req.ip
                    });

                    throw new AppError(
                        "You cannot modify this booking.",
                        403
                    );
                }

                // Step 6: Check valid status transitions.
                let permitted = false;

                if (
                    isFreelancer &&
                    booking.status === "pending" &&
                    status === "confirmed"
                ) {
                    permitted = true;
                }

                if (
                    isFreelancer &&
                    booking.status === "confirmed" &&
                    status === "completed"
                ) {
                    permitted = true;
                }

                if (
                    isClient &&
                    booking.status === "pending" &&
                    status === "cancelled"
                ) {
                    permitted = true;
                }

                if (!permitted) {
                    logger.warn("Invalid booking status change rejected", {
                        bookingId: id,
                        attemptedBy: userId,
                        from: booking.status,
                        to: status
                    });

                    throw new AppError(
                        "This booking status change is not allowed.",
                        409
                    );
                }

                // Step 7: Update only when the original
                // status still matches.
                updatedBooking = await Booking.findOneAndUpdate(
                    {
                        _id: booking._id,
                        status: booking.status
                    },
                    {
                        $set: { status }
                    },
                    {
                        new: true,
                        runValidators: true,
                        session
                    }
                );

                if (!updatedBooking) {
                    throw new AppError(
                        "Booking status changed. Please try again.",
                        409
                    );
                }

                // Step 8: Refund the simulated transaction
                // when the client cancels a booking.
                if (status === "cancelled") {
                    const result = await Transaction.updateOne(
                        {
                            booking: booking._id,
                            status: "completed"
                        },
                        {
                            $set: { status: "refunded" }
                        },
                        { session }
                    );

                    if (result.modifiedCount !== 1) {
                        throw new AppError(
                            "Booking transaction could not be refunded.",
                            409
                        );
                    }

                    refundedTransactionAmount = booking.amount;
                }
            });

        } finally {
            await session.endSession();
        }

        // Step 9: Record successful status update.
        logger.info("Booking status updated", {
            bookingId: id,
            updatedBy: userId,
            status
        });

        // A cancellation also refunds the simulated transaction.
        if (refundedTransactionAmount !== null) {
            logger.info("Transaction refunded", {
                bookingId: id,
                refundedBy: userId,
                amount: refundedTransactionAmount,
                status: "refunded"
            });
        }

        // Step 10: Return the updated booking.
        return res.status(200).json({
            success: true,
            message: "Booking status updated successfully.",
            data: {
                booking: updatedBooking
            }
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    createBooking,
    getMyBookings,
    updateBookingStatus
};