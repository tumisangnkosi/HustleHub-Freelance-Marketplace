
const request = require("supertest");
const app = require("../server");

const Booking = require("../models/Booking");
const Transaction = require("../models/Transaction");

// Helper function to register a test user.
const registerUser = async (role, email) => {
    const response = await request(app)
        .post("/api/auth/register")
        .send({
            fullName: "Booking Test User",
            email,
            password: "Password123",
            role
        });

    expect(response.status).toBe(201);

    return {
        user: response.body.data.user,
        token: response.body.data.token
    };
};

describe("Booking API", () => {

    describe("POST /api/bookings", () => {

        it("allows a client to book a gig and creates a transaction", async () => {

            // Step 1: Register a freelancer.
            const freelancer = await registerUser(
                "freelancer",
                "booking.freelancer@example.com"
            );

            // Step 2: Register a client.
            const client = await registerUser(
                "client",
                "booking.client@example.com"
            );

            // Step 3: Freelancer creates a gig.
            const gigResponse = await request(app)
                .post("/api/gigs")
                .set(
                    "Authorization",
                    `Bearer ${freelancer.token}`
                )
                .send({
                    title: "Website Development",
                    description:
                        "I will develop a professional responsive website.",
                    category: "Web Development",
                    price: 2500,
                    deliveryDays: 5
                });

            expect(gigResponse.status).toBe(201);

            const gigId = gigResponse.body.data.gig._id;

            // Step 4: Client books the gig.
            const bookingResponse = await request(app)
                .post("/api/bookings")
                .set(
                    "Authorization",
                    `Bearer ${client.token}`
                )
                .send({
                    gigId
                });

            // Step 5: Check the API response.
            expect(bookingResponse.status).toBe(201);
            expect(bookingResponse.body.success).toBe(true);

            expect(bookingResponse.body.data.booking.status)
                .toBe("pending");

            expect(bookingResponse.body.data.booking.amount)
                .toBe(2500);

            expect(bookingResponse.body.data.transaction.status)
                .toBe("completed");

            // Step 6: Check that the booking exists.
            const booking = await Booking.findById(
                bookingResponse.body.data.booking._id
            );

            expect(booking).not.toBeNull();
            expect(booking.client.toString())
                .toBe(client.user.id);

            expect(booking.freelancer.toString())
                .toBe(freelancer.user.id);

            // Step 7: Check that a transaction exists.
            const transaction = await Transaction.findOne({
                booking: booking._id
            });

            expect(transaction).not.toBeNull();
            expect(transaction.amount).toBe(2500);
            expect(transaction.client.toString())
                .toBe(client.user.id);

            expect(transaction.freelancer.toString())
                .toBe(freelancer.user.id);

            expect(transaction.paymentMethod)
                .toBe("simulated");
        });

        it("rejects booking requests without authentication", async () => {
            const response = await request(app)
                .post("/api/bookings")
                .send({
                    gigId: "507f1f77bcf86cd799439011"
                });

            expect(response.status).toBe(401);
            expect(response.body.success).toBe(false);
        });

        it("rejects freelancers from creating bookings", async () => {
            const freelancer = await registerUser(
                "freelancer",
                "unauthorised.freelancer@example.com"
            );

            const response = await request(app)
                .post("/api/bookings")
                .set(
                    "Authorization",
                    `Bearer ${freelancer.token}`
                )
                .send({
                    gigId: "507f1f77bcf86cd799439011"
                });

            expect(response.status).toBe(403);
            expect(response.body.success).toBe(false);
        });

        it("rejects an invalid gig ID", async () => {
            const client = await registerUser(
                "client",
                "invalid.gig.client@example.com"
            );

            const response = await request(app)
                .post("/api/bookings")
                .set(
                    "Authorization",
                    `Bearer ${client.token}`
                )
                .send({
                    gigId: "invalid-id"
                });

            expect(response.status).toBe(422);
            expect(response.body.success).toBe(false);
        });

        it("returns 404 when the gig does not exist", async () => {
            const client = await registerUser(
                "client",
                "missing.gig.client@example.com"
            );

            const response = await request(app)
                .post("/api/bookings")
                .set(
                    "Authorization",
                    `Bearer ${client.token}`
                )
                .send({
                    gigId: "507f1f77bcf86cd799439011"
                });

            expect(response.status).toBe(404);
            expect(response.body.success).toBe(false);
        });

it("prevents clients from manipulating booking prices", async () => {

    // Step 1: Register freelancer and client.
    const freelancer = await registerUser(
        "freelancer",
        "price.freelancer@example.com"
    );

    const client = await registerUser(
        "client",
        "price.client@example.com"
    );

    // Step 2: Freelancer creates a gig for R2500.
    const gigResponse = await request(app)
        .post("/api/gigs")
        .set(
            "Authorization",
            `Bearer ${freelancer.token}`
        )
        .send({
            title: "Professional Website Development",
            description:
                "I will develop a responsive website for your business.",
            category: "Web Development",
            price: 2500,
            deliveryDays: 5
        });

    expect(gigResponse.status).toBe(201);

    const gigId = gigResponse.body.data.gig._id;

    // Step 3: Client attempts to change the price.
    const bookingResponse = await request(app)
        .post("/api/bookings")
        .set(
            "Authorization",
            `Bearer ${client.token}`
        )
        .send({
            gigId,
            amount: 10,
            freelancer: client.user.id,
            status: "completed"
        });

    // Step 4: Booking still uses trusted gig details.
    expect(bookingResponse.status).toBe(201);

    const booking = bookingResponse.body.data.booking;
    const transaction = bookingResponse.body.data.transaction;

    expect(booking.amount).toBe(2500);
    expect(transaction.amount).toBe(2500);

    expect(booking.freelancer.toString())
        .toBe(freelancer.user.id);

    expect(transaction.freelancer.toString())
        .toBe(freelancer.user.id);

    expect(booking.status).toBe("pending");
});


it("rolls back the booking when transaction creation fails", async () => {

    // Step 1: Register freelancer and client.
    const freelancer = await registerUser(
        "freelancer",
        "rollback.freelancer@example.com"
    );

    const client = await registerUser(
        "client",
        "rollback.client@example.com"
    );

    // Step 2: Freelancer creates a gig.
    const gigResponse = await request(app)
        .post("/api/gigs")
        .set(
            "Authorization",
            `Bearer ${freelancer.token}`
        )
        .send({
            title: "Mobile App Development",
            description:
                "I will develop a professional mobile application.",
            category: "Mobile Development",
            price: 3500,
            deliveryDays: 7
        });

    expect(gigResponse.status).toBe(201);

    const gigId = gigResponse.body.data.gig._id;

    // Step 3: Simulate a failure when saving the transaction.
    const transactionSpy = jest
        .spyOn(Transaction, "create")
        .mockRejectedValueOnce(
            new Error("Simulated transaction failure")
        );

    let bookingResponse;

    try {
        // Step 4: Attempt to create the booking.
        bookingResponse = await request(app)
            .post("/api/bookings")
            .set(
                "Authorization",
                `Bearer ${client.token}`
            )
            .send({ gigId });

    } finally {
        // Restore the original Transaction.create function.
        transactionSpy.mockRestore();
    }

    // Step 5: The API should report a server error.
    expect(bookingResponse.status).toBe(500);
    expect(bookingResponse.body.success).toBe(false);

    // Step 6: Verify no booking was saved.
    const bookings = await Booking.find({ gig: gigId });
    expect(bookings).toHaveLength(0);

    // Step 7: Verify no transaction was saved.
    const transactions = await Transaction.find({
        freelancer: freelancer.user.id
    });

    expect(transactions).toHaveLength(0);
});

    });

describe("GET /api/bookings/my", () => {

    it("allows a client to view their own bookings", async () => {

        // Step 1: Register a freelancer.
        const freelancer = await registerUser(
            "freelancer",
            "history.freelancer@example.com"
        );

        // Step 2: Register a client.
        const client = await registerUser(
            "client",
            "history.client@example.com"
        );

        // Step 3: Freelancer creates a gig.
        const gigResponse = await request(app)
            .post("/api/gigs")
            .set(
                "Authorization",
                `Bearer ${freelancer.token}`
            )
            .send({
                title: "Website Design",
                description:
                    "I will design a professional website for your business.",
                category: "Web Development",
                price: 1800,
                deliveryDays: 4
            });

        expect(gigResponse.status).toBe(201);

        const gigId = gigResponse.body.data.gig._id;

        // Step 4: Client books the gig.
        const bookingResponse = await request(app)
            .post("/api/bookings")
            .set(
                "Authorization",
                `Bearer ${client.token}`
            )
            .send({ gigId });

        expect(bookingResponse.status).toBe(201);

        // Step 5: Client requests booking history.
        const historyResponse = await request(app)
            .get("/api/bookings/my")
            .set(
                "Authorization",
                `Bearer ${client.token}`
            );

        // Step 6: Verify the booking history.
        expect(historyResponse.status).toBe(200);
        expect(historyResponse.body.success).toBe(true);

        expect(historyResponse.body.data.total).toBe(1);
        expect(historyResponse.body.data.bookings).toHaveLength(1);

        // Step 7: Verify the correct booking was returned.
        const booking = historyResponse.body.data.bookings[0];

        expect(booking.client._id).toBe(client.user.id);
        expect(booking.gig.title).toBe("Website Design");
        expect(booking.amount).toBe(1800);
        expect(booking.status).toBe("pending");
    });

it("allows a freelancer to view bookings for their gigs", async () => {

    // Step 1: Register a freelancer.
    const freelancer = await registerUser(
        "freelancer",
        "freelancer.history@example.com"
    );

    // Step 2: Register a client.
    const client = await registerUser(
        "client",
        "client.freelancer.history@example.com"
    );

    // Step 3: Freelancer creates a gig.
    const gigResponse = await request(app)
        .post("/api/gigs")
        .set(
            "Authorization",
            `Bearer ${freelancer.token}`
        )
        .send({
            title: "Mobile Application Development",
            description:
                "I will build a professional Android mobile application.",
            category: "Mobile Development",
            price: 3200,
            deliveryDays: 7
        });

    expect(gigResponse.status).toBe(201);

    const gigId = gigResponse.body.data.gig._id;

    // Step 4: Client books the freelancer's gig.
    const bookingResponse = await request(app)
        .post("/api/bookings")
        .set(
            "Authorization",
            `Bearer ${client.token}`
        )
        .send({ gigId });

    expect(bookingResponse.status).toBe(201);

    // Step 5: Freelancer requests booking history.
    const historyResponse = await request(app)
        .get("/api/bookings/my")
        .set(
            "Authorization",
            `Bearer ${freelancer.token}`
        );

    // Step 6: Verify the response.
    expect(historyResponse.status).toBe(200);
    expect(historyResponse.body.success).toBe(true);

    expect(historyResponse.body.data.total).toBe(1);
    expect(historyResponse.body.data.bookings).toHaveLength(1);

    // Step 7: Confirm the booking belongs to this freelancer.
    const booking = historyResponse.body.data.bookings[0];

    expect(booking.freelancer._id)
        .toBe(freelancer.user.id);

    expect(booking.client._id)
        .toBe(client.user.id);

    expect(booking.gig.title)
        .toBe("Mobile Application Development");

    expect(booking.amount).toBe(3200);
    expect(booking.status).toBe("pending");
});

it("prevents clients from viewing another client's bookings", async () => {

    // Step 1: Register a freelancer.
    const freelancer = await registerUser(
        "freelancer",
        "privacy.freelancer@example.com"
    );

    // Step 2: Register two different clients.
    const clientA = await registerUser(
        "client",
        "privacy.clientA@example.com"
    );

    const clientB = await registerUser(
        "client",
        "privacy.clientB@example.com"
    );

    // Step 3: Freelancer creates a gig.
    const gigResponse = await request(app)
        .post("/api/gigs")
        .set(
            "Authorization",
            `Bearer ${freelancer.token}`
        )
        .send({
            title: "Graphic Design Service",
            description:
                "I will create professional graphic designs for businesses.",
            category: "Graphic Design",
            price: 1500,
            deliveryDays: 3
        });

    expect(gigResponse.status).toBe(201);

    const gigId = gigResponse.body.data.gig._id;

    // Step 4: Client A books the gig.
    const bookingResponse = await request(app)
        .post("/api/bookings")
        .set(
            "Authorization",
            `Bearer ${clientA.token}`
        )
        .send({ gigId });

    expect(bookingResponse.status).toBe(201);

    // Step 5: Client B requests their own booking history.
    const response = await request(app)
        .get("/api/bookings/my")
        .set(
            "Authorization",
            `Bearer ${clientB.token}`
        );

    // Step 6: Client B must not see Client A's booking.
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.total).toBe(0);
    expect(response.body.data.bookings).toEqual([]);

    // Step 7: Confirm Client A's booking still exists.
    const savedBooking = await Booking.findById(
        bookingResponse.body.data.booking._id
    );

    expect(savedBooking).not.toBeNull();
    expect(savedBooking.client.toString())
        .toBe(clientA.user.id);
});

it("prevents freelancers from viewing another freelancer's bookings", async () => {

    // Step 1: Register two freelancers.
    const freelancerA = await registerUser(
        "freelancer",
        "privacy.freelancerA@example.com"
    );

    const freelancerB = await registerUser(
        "freelancer",
        "privacy.freelancerB@example.com"
    );

    // Step 2: Register a client.
    const client = await registerUser(
        "client",
        "privacy.freelancer.client@example.com"
    );

    // Step 3: Freelancer A creates a gig.
    const gigResponse = await request(app)
        .post("/api/gigs")
        .set(
            "Authorization",
            `Bearer ${freelancerA.token}`
        )
        .send({
            title: "Website Development Service",
            description:
                "I will create a responsive website for your business.",
            category: "Web Development",
            price: 2000,
            deliveryDays: 5
        });

    expect(gigResponse.status).toBe(201);

    const gigId = gigResponse.body.data.gig._id;

    // Step 4: Client books Freelancer A's gig.
    const bookingResponse = await request(app)
        .post("/api/bookings")
        .set(
            "Authorization",
            `Bearer ${client.token}`
        )
        .send({ gigId });

    expect(bookingResponse.status).toBe(201);

    // Step 5: Freelancer B requests their booking history.
    const response = await request(app)
        .get("/api/bookings/my")
        .set(
            "Authorization",
            `Bearer ${freelancerB.token}`
        );

    // Step 6: Freelancer B must not see Freelancer A's booking.
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.total).toBe(0);
    expect(response.body.data.bookings).toEqual([]);

    // Step 7: Ensure Freelancer A's booking still exists.
    const savedBooking = await Booking.findById(
        bookingResponse.body.data.booking._id
    );

    expect(savedBooking).not.toBeNull();

    expect(savedBooking.freelancer.toString())
        .toBe(freelancerA.user.id);
});

it("rejects booking history requests without authentication", async () => {

    // Send a request without a JWT.
    const response = await request(app)
        .get("/api/bookings/my");

    // Authentication is required.
    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
});

it("returns an empty history when a client has no bookings", async () => {

    // Step 1: Register a client.
    const client = await registerUser(
        "client",
        "empty.history.client@example.com"
    );

    // Step 2: Retrieve the client's booking history.
    const response = await request(app)
        .get("/api/bookings/my")
        .set(
            "Authorization",
            `Bearer ${client.token}`
        );

    // Step 3: The request succeeds.
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);

    // Step 4: No bookings should be returned.
    expect(response.body.data.total).toBe(0);
    expect(response.body.data.bookings).toEqual([]);
});

});

describe("PATCH /api/bookings/:id/status", () => {

    it("allows a freelancer to confirm their own booking", async () => {

        // Step 1: Register freelancer and client.
        const freelancer = await registerUser(
            "freelancer",
            "status.freelancer@example.com"
        );

        const client = await registerUser(
            "client",
            "status.client@example.com"
        );

        // Step 2: Freelancer creates a gig.
        const gigResponse = await request(app)
            .post("/api/gigs")
            .set(
                "Authorization",
                `Bearer ${freelancer.token}`
            )
            .send({
                title: "Professional Website Development",
                description:
                    "I will build a responsive website for your business.",
                category: "Web Development",
                price: 2500,
                deliveryDays: 5
            });

        expect(gigResponse.status).toBe(201);

        const gigId = gigResponse.body.data.gig._id;

        // Step 3: Client books the gig.
        const bookingResponse = await request(app)
            .post("/api/bookings")
            .set(
                "Authorization",
                `Bearer ${client.token}`
            )
            .send({ gigId });

        expect(bookingResponse.status).toBe(201);

        const bookingId =
            bookingResponse.body.data.booking._id;

        // Step 4: Freelancer confirms booking.
        const response = await request(app)
            .patch(`/api/bookings/${bookingId}/status`)
            .set(
                "Authorization",
                `Bearer ${freelancer.token}`
            )
            .send({
                status: "confirmed"
            });

        // Step 5: Check the response.
        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data.booking.status)
            .toBe("confirmed");

        // Step 6: Confirm MongoDB saved the new status.
        const savedBooking = await Booking.findById(
            bookingId
        );

        expect(savedBooking.status).toBe("confirmed");
    });

it("allows a freelancer to complete a confirmed booking", async () => {

    // Step 1: Register a freelancer and client.
    const freelancer = await registerUser(
        "freelancer",
        "complete.freelancer@example.com"
    );

    const client = await registerUser(
        "client",
        "complete.client@example.com"
    );

    // Step 2: Freelancer creates a gig.
    const gigResponse = await request(app)
        .post("/api/gigs")
        .set(
            "Authorization",
            `Bearer ${freelancer.token}`
        )
        .send({
            title: "Mobile Application Development",
            description:
                "I will develop a professional Android application.",
            category: "Mobile Development",
            price: 3500,
            deliveryDays: 7
        });

    expect(gigResponse.status).toBe(201);

    const gigId = gigResponse.body.data.gig._id;

    // Step 3: Client creates a booking.
    const bookingResponse = await request(app)
        .post("/api/bookings")
        .set(
            "Authorization",
            `Bearer ${client.token}`
        )
        .send({ gigId });

    expect(bookingResponse.status).toBe(201);

    const bookingId =
        bookingResponse.body.data.booking._id;

    // Step 4: Freelancer confirms the booking.
    const confirmResponse = await request(app)
        .patch(`/api/bookings/${bookingId}/status`)
        .set(
            "Authorization",
            `Bearer ${freelancer.token}`
        )
        .send({
            status: "confirmed"
        });

    expect(confirmResponse.status).toBe(200);

    expect(confirmResponse.body.data.booking.status)
        .toBe("confirmed");

    // Step 5: Freelancer completes the booking.
    const completeResponse = await request(app)
        .patch(`/api/bookings/${bookingId}/status`)
        .set(
            "Authorization",
            `Bearer ${freelancer.token}`
        )
        .send({
            status: "completed"
        });

    // Step 6: Verify the response.
    expect(completeResponse.status).toBe(200);
    expect(completeResponse.body.success).toBe(true);

    expect(completeResponse.body.data.booking.status)
        .toBe("completed");

    // Step 7: Verify MongoDB saved the final status.
    const savedBooking = await Booking.findById(bookingId);

    expect(savedBooking).not.toBeNull();
    expect(savedBooking.status).toBe("completed");
});

it("allows a client to cancel a pending booking and refunds the transaction", async () => {

    // Step 1: Register a freelancer and client.
    const freelancer = await registerUser(
        "freelancer",
        "cancel.freelancer@example.com"
    );

    const client = await registerUser(
        "client",
        "cancel.client@example.com"
    );

    // Step 2: Freelancer creates a gig.
    const gigResponse = await request(app)
        .post("/api/gigs")
        .set(
            "Authorization",
            `Bearer ${freelancer.token}`
        )
        .send({
            title: "Graphic Design Service",
            description:
                "I will create professional graphic designs for businesses.",
            category: "Graphic Design",
            price: 1800,
            deliveryDays: 4
        });

    expect(gigResponse.status).toBe(201);

    const gigId = gigResponse.body.data.gig._id;

    // Step 3: Client books the gig.
    const bookingResponse = await request(app)
        .post("/api/bookings")
        .set(
            "Authorization",
            `Bearer ${client.token}`
        )
        .send({ gigId });

    expect(bookingResponse.status).toBe(201);

    const bookingId = bookingResponse.body.data.booking._id;

    // Step 4: Verify the initial transaction.
    const originalTransaction = await Transaction.findOne({
        booking: bookingId
    });

    expect(originalTransaction).not.toBeNull();
    expect(originalTransaction.status).toBe("completed");

    // Step 5: Client cancels the booking.
    const cancelResponse = await request(app)
        .patch(`/api/bookings/${bookingId}/status`)
        .set(
            "Authorization",
            `Bearer ${client.token}`
        )
        .send({
            status: "cancelled"
        });

    // Step 6: Check the API response.
    expect(cancelResponse.status).toBe(200);
    expect(cancelResponse.body.success).toBe(true);

    expect(cancelResponse.body.data.booking.status)
        .toBe("cancelled");

    // Step 7: Verify the booking was cancelled.
    const savedBooking = await Booking.findById(bookingId);

    expect(savedBooking).not.toBeNull();
    expect(savedBooking.status).toBe("cancelled");

    // Step 8: Verify the simulated refund.
    const refundedTransaction = await Transaction.findOne({
        booking: bookingId
    });

    expect(refundedTransaction).not.toBeNull();
    expect(refundedTransaction.status).toBe("refunded");

    // Step 9: Confirm the transaction amount stays unchanged.
    expect(refundedTransaction.amount).toBe(1800);
});

it("prevents a freelancer from updating another freelancer's booking", async () => {

    // Step 1: Register two freelancers.
    const freelancerA = await registerUser(
        "freelancer",
        "status.owner@example.com"
    );

    const freelancerB = await registerUser(
        "freelancer",
        "status.other@example.com"
    );

    // Step 2: Register a client.
    const client = await registerUser(
        "client",
        "status.ownership.client@example.com"
    );

    // Step 3: Freelancer A creates a gig.
    const gigResponse = await request(app)
        .post("/api/gigs")
        .set(
            "Authorization",
            `Bearer ${freelancerA.token}`
        )
        .send({
            title: "Website Development Service",
            description:
                "I will build a professional responsive website for your business.",
            category: "Web Development",
            price: 2800,
            deliveryDays: 5
        });

    expect(gigResponse.status).toBe(201);

    const gigId = gigResponse.body.data.gig._id;

    // Step 4: Client books Freelancer A's gig.
    const bookingResponse = await request(app)
        .post("/api/bookings")
        .set(
            "Authorization",
            `Bearer ${client.token}`
        )
        .send({ gigId });

    expect(bookingResponse.status).toBe(201);

    const bookingId = bookingResponse.body.data.booking._id;

    // Step 5: Freelancer B tries to confirm the booking.
    const response = await request(app)
        .patch(`/api/bookings/${bookingId}/status`)
        .set(
            "Authorization",
            `Bearer ${freelancerB.token}`
        )
        .send({
            status: "confirmed"
        });

    // Step 6: The API must reject the request.
    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);

    // Step 7: The booking must remain pending.
    const savedBooking = await Booking.findById(bookingId);

    expect(savedBooking).not.toBeNull();
    expect(savedBooking.status).toBe("pending");
    expect(savedBooking.freelancer.toString())
        .toBe(freelancerA.user.id);

    // Step 8: The transaction must remain unchanged.
    const transaction = await Transaction.findOne({
        booking: bookingId
    });

    expect(transaction).not.toBeNull();
    expect(transaction.status).toBe("completed");
});

it("prevents a client from cancelling another client's booking", async () => {

    // Step 1: Register a freelancer.
    const freelancer = await registerUser(
        "freelancer",
        "client.owner.freelancer@example.com"
    );

    // Step 2: Register two different clients.
    const clientA = await registerUser(
        "client",
        "booking.owner.client@example.com"
    );

    const clientB = await registerUser(
        "client",
        "booking.other.client@example.com"
    );

    // Step 3: Freelancer creates a gig.
    const gigResponse = await request(app)
        .post("/api/gigs")
        .set(
            "Authorization",
            `Bearer ${freelancer.token}`
        )
        .send({
            title: "Graphic Design Package",
            description:
                "I will create professional branding designs for your business.",
            category: "Graphic Design",
            price: 1900,
            deliveryDays: 4
        });

    expect(gigResponse.status).toBe(201);

    const gigId = gigResponse.body.data.gig._id;

    // Step 4: Client A books the gig.
    const bookingResponse = await request(app)
        .post("/api/bookings")
        .set(
            "Authorization",
            `Bearer ${clientA.token}`
        )
        .send({ gigId });

    expect(bookingResponse.status).toBe(201);

    const bookingId = bookingResponse.body.data.booking._id;

    // Step 5: Client B attempts to cancel Client A's booking.
    const response = await request(app)
        .patch(`/api/bookings/${bookingId}/status`)
        .set(
            "Authorization",
            `Bearer ${clientB.token}`
        )
        .send({
            status: "cancelled"
        });

    // Step 6: The request must be rejected.
    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);

    // Step 7: Verify the booking was not cancelled.
    const savedBooking = await Booking.findById(bookingId);

    expect(savedBooking).not.toBeNull();
    expect(savedBooking.status).toBe("pending");

    expect(savedBooking.client.toString())
        .toBe(clientA.user.id);

    // Step 8: Verify the simulated transaction was not refunded.
    const transaction = await Transaction.findOne({
        booking: bookingId
    });

    expect(transaction).not.toBeNull();
    expect(transaction.status).toBe("completed");
});

it("prevents completing a booking before confirmation", async () => {

    // Step 1: Register a freelancer and client.
    const freelancer = await registerUser(
        "freelancer",
        "transition.freelancer@example.com"
    );

    const client = await registerUser(
        "client",
        "transition.client@example.com"
    );

    // Step 2: Freelancer creates a gig.
    const gigResponse = await request(app)
        .post("/api/gigs")
        .set(
            "Authorization",
            `Bearer ${freelancer.token}`
        )
        .send({
            title: "Website Maintenance Service",
            description:
                "I will maintain and update your professional website.",
            category: "Web Development",
            price: 2200,
            deliveryDays: 5
        });

    expect(gigResponse.status).toBe(201);

    const gigId = gigResponse.body.data.gig._id;

    // Step 3: Client creates a pending booking.
    const bookingResponse = await request(app)
        .post("/api/bookings")
        .set(
            "Authorization",
            `Bearer ${client.token}`
        )
        .send({ gigId });

    expect(bookingResponse.status).toBe(201);

    const bookingId = bookingResponse.body.data.booking._id;

    // Step 4: Freelancer attempts to skip confirmation.
    const response = await request(app)
        .patch(`/api/bookings/${bookingId}/status`)
        .set(
            "Authorization",
            `Bearer ${freelancer.token}`
        )
        .send({ status: "completed" });

    // Step 5: The transition must be rejected.
    expect(response.status).toBe(409);
    expect(response.body.success).toBe(false);

    // Step 6: Booking must remain pending.
    const savedBooking = await Booking.findById(bookingId);

    expect(savedBooking.status).toBe("pending");

    // Step 7: Transaction must remain unchanged.
    const transaction = await Transaction.findOne({
        booking: bookingId
    });

    expect(transaction).not.toBeNull();
    expect(transaction.status).toBe("completed");
});

it("rejects booking status updates without authentication", async () => {

    // Step 1: Send a PATCH request without a JWT.
    const response = await request(app)
        .patch(
            "/api/bookings/507f1f77bcf86cd799439011/status"
        )
        .send({
            status: "confirmed"
        });

    // Step 2: Authentication must be required.
    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);

    // Step 3: No booking should have been modified.
    const bookings = await Booking.find({});

    expect(bookings).toHaveLength(0);
});

it("rejects an invalid booking ID", async () => {

    // Step 1: Register a freelancer.
    const freelancer = await registerUser(
        "freelancer",
        "invalid.status.id@example.com"
    );

    // Step 2: Attempt to update an invalid booking ID.
    const response = await request(app)
        .patch("/api/bookings/not-a-valid-id/status")
        .set(
            "Authorization",
            `Bearer ${freelancer.token}`
        )
        .send({
            status: "confirmed"
        });

    // Step 3: Input validation must reject the ID.
    expect(response.status).toBe(422);
    expect(response.body.success).toBe(false);

    expect(response.body.errors.length)
        .toBeGreaterThan(0);
});

it("rejects unsupported booking statuses", async () => {

    // Step 1: Register a freelancer.
    const freelancer = await registerUser(
        "freelancer",
        "invalid.status.value@example.com"
    );

    // Step 2: Submit an unsupported status.
    const response = await request(app)
        .patch(
            "/api/bookings/507f1f77bcf86cd799439011/status"
        )
        .set(
            "Authorization",
            `Bearer ${freelancer.token}`
        )
        .send({
            status: "approved"
        });

    // Step 3: Validation must reject the status.
    expect(response.status).toBe(422);
    expect(response.body.success).toBe(false);

    expect(response.body.errors.length)
        .toBeGreaterThan(0);
});

it("rolls back cancellation when the simulated refund fails", async () => {

    // Step 1: Register freelancer and client.
    const freelancer = await registerUser(
        "freelancer",
        "refund.failure.freelancer@example.com"
    );

    const client = await registerUser(
        "client",
        "refund.failure.client@example.com"
    );

    // Step 2: Freelancer creates a gig.
    const gigResponse = await request(app)
        .post("/api/gigs")
        .set(
            "Authorization",
            `Bearer ${freelancer.token}`
        )
        .send({
            title: "Website Development Service",
            description:
                "I will develop a professional responsive business website.",
            category: "Web Development",
            price: 2500,
            deliveryDays: 5
        });

    expect(gigResponse.status).toBe(201);

    const gigId = gigResponse.body.data.gig._id;

    // Step 3: Client books the gig.
    const bookingResponse = await request(app)
        .post("/api/bookings")
        .set(
            "Authorization",
            `Bearer ${client.token}`
        )
        .send({ gigId });

    expect(bookingResponse.status).toBe(201);

    const bookingId = bookingResponse.body.data.booking._id;

    // Step 4: Simulate a failed refund update.
    const refundSpy = jest
        .spyOn(Transaction, "updateOne")
        .mockResolvedValueOnce({
            acknowledged: true,
            matchedCount: 0,
            modifiedCount: 0
        });

    let response;

    try {
        // Step 5: Client attempts to cancel.
        response = await request(app)
            .patch(`/api/bookings/${bookingId}/status`)
            .set(
                "Authorization",
                `Bearer ${client.token}`
            )
            .send({
                status: "cancelled"
            });
    } finally {
        // Restore the original database method.
        refundSpy.mockRestore();
    }

    // Step 6: Refund failure must be reported.
    expect(response.status).toBe(409);
    expect(response.body.success).toBe(false);

    // Step 7: Booking must remain pending.
    const savedBooking = await Booking.findById(bookingId);

    expect(savedBooking).not.toBeNull();
    expect(savedBooking.status).toBe("pending");

    // Step 8: Transaction must remain completed.
    const savedTransaction = await Transaction.findOne({
        booking: bookingId
    });

    expect(savedTransaction).not.toBeNull();
    expect(savedTransaction.status).toBe("completed");
});



});
});
