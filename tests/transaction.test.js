
const request = require("supertest");
const app = require("../server");

const Transaction = require("../models/Transaction");

// Register a test user and return their details and JWT.
const registerUser = async (role, email) => {
    const response = await request(app)
        .post("/api/auth/register")
        .send({
            fullName: "Transaction Test User",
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

describe("Transaction API", () => {

    describe("GET /api/transactions/my", () => {

        it("allows a client to view their own transactions", async () => {

            // Step 1: Register a freelancer.
            const freelancer = await registerUser(
                "freelancer",
                "transaction.freelancer@example.com"
            );

            // Step 2: Register a client.
            const client = await registerUser(
                "client",
                "transaction.client@example.com"
            );

            // Step 3: Freelancer creates a gig.
            const gigResponse = await request(app)
                .post("/api/gigs")
                .set(
                    "Authorization",
                    `Bearer ${freelancer.token}`
                )
                .send({
                    title: "Professional Website Development",
                    description:
                        "I will create a responsive website for your business.",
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
                .send({ gigId });

            expect(bookingResponse.status).toBe(201);

            const bookingId =
                bookingResponse.body.data.booking._id;

            // Step 5: Client requests transaction history.
            const response = await request(app)
                .get("/api/transactions/my")
                .set(
                    "Authorization",
                    `Bearer ${client.token}`
                );

            // Step 6: Check the API response.
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);

            expect(response.body.data.total).toBe(1);
            expect(response.body.data.transactions)
                .toHaveLength(1);

            // Step 7: Verify the returned transaction.
            const transaction =
                response.body.data.transactions[0];

            expect(transaction.amount).toBe(2500);
            expect(transaction.status).toBe("completed");
            expect(transaction.paymentMethod)
                .toBe("simulated");

            expect(transaction.booking._id)
                .toBe(bookingId);

            expect(transaction.booking.gig.title)
                .toBe("Professional Website Development");

            // Step 8: Verify the transaction exists in MongoDB.
            const savedTransaction = await Transaction.findOne({
                booking: bookingId
            });

            expect(savedTransaction).not.toBeNull();

            expect(savedTransaction.client.toString())
                .toBe(client.user.id);

            expect(savedTransaction.freelancer.toString())
                .toBe(freelancer.user.id);
        });

it("allows a freelancer to view transactions for their gigs", async () => {

    // Step 1: Register a freelancer.
    const freelancer = await registerUser(
        "freelancer",
        "income.history.freelancer@example.com"
    );

    // Step 2: Register a client.
    const client = await registerUser(
        "client",
        "income.history.client@example.com"
    );

    // Step 3: Freelancer creates a gig.
    const gigResponse = await request(app)
        .post("/api/gigs")
        .set(
            "Authorization",
            `Bearer ${freelancer.token}`
        )
        .send({
            title: "Mobile App Development",
            description:
                "I will develop a professional Android mobile application.",
            category: "Mobile Development",
            price: 3500,
            deliveryDays: 7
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

    const bookingId = bookingResponse.body.data.booking._id;

    // Step 5: Freelancer requests their transaction history.
    const response = await request(app)
        .get("/api/transactions/my")
        .set(
            "Authorization",
            `Bearer ${freelancer.token}`
        );

    // Step 6: Verify the API response.
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.total).toBe(1);

    expect(response.body.data.transactions)
        .toHaveLength(1);

    // Step 7: Verify the transaction details.
    const transaction = response.body.data.transactions[0];

    expect(transaction.amount).toBe(3500);
    expect(transaction.status).toBe("completed");

    expect(transaction.freelancer)
        .toBe(freelancer.user.id);

    expect(transaction.client)
        .toBe(client.user.id);

    expect(transaction.booking._id)
        .toBe(bookingId);

    expect(transaction.booking.gig.title)
        .toBe("Mobile App Development");

    // Step 8: Confirm the saved transaction belongs
    // to the correct freelancer.
    const savedTransaction = await Transaction.findOne({
        booking: bookingId
    });

    expect(savedTransaction).not.toBeNull();

    expect(savedTransaction.freelancer.toString())
        .toBe(freelancer.user.id);
});

it("prevents clients from viewing another client's transactions", async () => {

    // Step 1: Register a freelancer.
    const freelancer = await registerUser(
        "freelancer",
        "transaction.privacy.freelancer@example.com"
    );

    // Step 2: Register two clients.
    const clientA = await registerUser(
        "client",
        "transaction.privacy.clientA@example.com"
    );

    const clientB = await registerUser(
        "client",
        "transaction.privacy.clientB@example.com"
    );

    // Step 3: Freelancer creates a gig.
    const gigResponse = await request(app)
        .post("/api/gigs")
        .set("Authorization", `Bearer ${freelancer.token}`)
        .send({
            title: "Website Design Service",
            description:
                "I will create a professional website design for your business.",
            category: "Web Development",
            price: 2000,
            deliveryDays: 5
        });

    expect(gigResponse.status).toBe(201);

    const gigId = gigResponse.body.data.gig._id;

    // Step 4: Client A books the gig.
    const bookingResponse = await request(app)
        .post("/api/bookings")
        .set("Authorization", `Bearer ${clientA.token}`)
        .send({ gigId });

    expect(bookingResponse.status).toBe(201);

    const bookingId = bookingResponse.body.data.booking._id;

    // Step 5: Client B requests their transactions.
    const response = await request(app)
        .get("/api/transactions/my")
        .set("Authorization", `Bearer ${clientB.token}`);

    // Step 6: Client B must not see Client A's transaction.
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.total).toBe(0);
    expect(response.body.data.transactions).toEqual([]);

    // Step 7: Verify Client A's transaction still exists.
    const savedTransaction = await Transaction.findOne({
        booking: bookingId
    });

    expect(savedTransaction).not.toBeNull();
    expect(savedTransaction.client.toString())
        .toBe(clientA.user.id);
});

it("prevents freelancers from viewing another freelancer's transactions", async () => {

    // Step 1: Register two freelancers.
    const freelancerA = await registerUser(
        "freelancer",
        "transaction.owner.freelancer@example.com"
    );

    const freelancerB = await registerUser(
        "freelancer",
        "transaction.other.freelancer@example.com"
    );

    // Step 2: Register a client.
    const client = await registerUser(
        "client",
        "transaction.privacy.testclient@example.com"
    );

    // Step 3: Freelancer A creates a gig.
    const gigResponse = await request(app)
        .post("/api/gigs")
        .set("Authorization", `Bearer ${freelancerA.token}`)
        .send({
            title: "Graphic Design Package",
            description:
                "I will create professional graphics and branding designs.",
            category: "Graphic Design",
            price: 1800,
            deliveryDays: 4
        });

    expect(gigResponse.status).toBe(201);

    const gigId = gigResponse.body.data.gig._id;

    // Step 4: Client books Freelancer A's gig.
    const bookingResponse = await request(app)
        .post("/api/bookings")
        .set("Authorization", `Bearer ${client.token}`)
        .send({ gigId });

    expect(bookingResponse.status).toBe(201);

    const bookingId = bookingResponse.body.data.booking._id;

    // Step 5: Freelancer B requests their transactions.
    const response = await request(app)
        .get("/api/transactions/my")
        .set("Authorization", `Bearer ${freelancerB.token}`);

    // Step 6: Freelancer B must receive an empty list.
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.total).toBe(0);
    expect(response.body.data.transactions).toEqual([]);

    // Step 7: Freelancer A's transaction must still exist.
    const savedTransaction = await Transaction.findOne({
        booking: bookingId
    });

    expect(savedTransaction).not.toBeNull();

    expect(savedTransaction.freelancer.toString())
        .toBe(freelancerA.user.id);

    expect(savedTransaction.amount).toBe(1800);
    expect(savedTransaction.status).toBe("completed");
});

it("rejects transaction history requests without authentication", async () => {

    const response = await request(app)
        .get("/api/transactions/my");

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
});


    });

describe("GET /api/transactions/income", () => {

    it("calculates the freelancer's total simulated income", async () => {

        // Step 1: Register a freelancer and client.
        const freelancer = await registerUser(
            "freelancer",
            "income.total.freelancer@example.com"
        );

        const client = await registerUser(
            "client",
            "income.total.client@example.com"
        );

        // Step 2: Create two different gigs.
        const gigs = [
            {
                title: "Website Development",
                description:
                    "I will develop a professional responsive website.",
                category: "Web Development",
                price: 2500,
                deliveryDays: 5
            },
            {
                title: "Graphic Design Package",
                description:
                    "I will create professional branding and graphic designs.",
                category: "Graphic Design",
                price: 1500,
                deliveryDays: 3
            }
        ];

        // Step 3: Create a booking for each gig.
        for (const gig of gigs) {

            const gigResponse = await request(app)
                .post("/api/gigs")
                .set(
                    "Authorization",
                    `Bearer ${freelancer.token}`
                )
                .send(gig);

            expect(gigResponse.status).toBe(201);

            const bookingResponse = await request(app)
                .post("/api/bookings")
                .set(
                    "Authorization",
                    `Bearer ${client.token}`
                )
                .send({
                    gigId: gigResponse.body.data.gig._id
                });

            expect(bookingResponse.status).toBe(201);
        }

        // Step 4: Freelancer requests income summary.
        const response = await request(app)
            .get("/api/transactions/income")
            .set(
                "Authorization",
                `Bearer ${freelancer.token}`
            );

        // Step 5: Verify the income calculation.
        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);

        const income = response.body.data.income;

        expect(income.totalIncome).toBe(4000);
        expect(income.completedTransactions).toBe(2);
        expect(income.refundedTransactions).toBe(0);
        expect(income.refundedAmount).toBe(0);
    });

it("excludes refunded transactions from freelancer income", async () => {

    // Step 1: Register a freelancer and client.
    const freelancer = await registerUser(
        "freelancer",
        "refund.income.freelancer@example.com"
    );

    const client = await registerUser(
        "client",
        "refund.income.client@example.com"
    );

    // Step 2: Create two gigs.
    const gigs = [
        {
            title: "Website Development",
            description:
                "I will develop a professional responsive website.",
            category: "Web Development",
            price: 2500,
            deliveryDays: 5
        },
        {
            title: "Graphic Design Package",
            description:
                "I will create professional branding and graphic designs.",
            category: "Graphic Design",
            price: 1500,
            deliveryDays: 3
        }
    ];

    const bookingIds = [];

    // Step 3: Book both gigs.
    for (const gig of gigs) {
        const gigResponse = await request(app)
            .post("/api/gigs")
            .set(
                "Authorization",
                `Bearer ${freelancer.token}`
            )
            .send(gig);

        expect(gigResponse.status).toBe(201);

        const bookingResponse = await request(app)
            .post("/api/bookings")
            .set(
                "Authorization",
                `Bearer ${client.token}`
            )
            .send({
                gigId: gigResponse.body.data.gig._id
            });

        expect(bookingResponse.status).toBe(201);

        bookingIds.push(
            bookingResponse.body.data.booking._id
        );
    }

    // Step 4: Client cancels the second booking.
    const cancelResponse = await request(app)
        .patch(`/api/bookings/${bookingIds[1]}/status`)
        .set(
            "Authorization",
            `Bearer ${client.token}`
        )
        .send({
            status: "cancelled"
        });

    expect(cancelResponse.status).toBe(200);

    // Step 5: Verify the second transaction was refunded.
    const refundedTransaction = await Transaction.findOne({
        booking: bookingIds[1]
    });

    expect(refundedTransaction).not.toBeNull();
    expect(refundedTransaction.status).toBe("refunded");

    // Step 6: Freelancer requests their income summary.
    const response = await request(app)
        .get("/api/transactions/income")
        .set(
            "Authorization",
            `Bearer ${freelancer.token}`
        );

    expect(response.status).toBe(200);

    const income = response.body.data.income;

    // Step 7: Only the non-refunded transaction counts.
    expect(income.totalIncome).toBe(2500);
    expect(income.completedTransactions).toBe(1);

    // Step 8: Refunded transaction is recorded separately.
    expect(income.refundedTransactions).toBe(1);
    expect(income.refundedAmount).toBe(1500);
});

it("prevents clients from accessing freelancer income", async () => {

    // Step 1: Register a client.
    const client = await registerUser(
        "client",
        "income.access.client@example.com"
    );

    // Step 2: Client attempts to access freelancer income.
    const response = await request(app)
        .get("/api/transactions/income")
        .set(
            "Authorization",
            `Bearer ${client.token}`
        );

    // Step 3: The request must be rejected.
    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
});

it("prevents freelancers from viewing another freelancer's income", async () => {

    // Step 1: Register two freelancers.
    const freelancerA = await registerUser(
        "freelancer",
        "income.owner.freelancer@example.com"
    );

    const freelancerB = await registerUser(
        "freelancer",
        "income.other.freelancer@example.com"
    );

    // Step 2: Register a client.
    const client = await registerUser(
        "client",
        "income.privacy.client@example.com"
    );

    // Step 3: Freelancer A creates a gig.
    const gigResponse = await request(app)
        .post("/api/gigs")
        .set("Authorization", `Bearer ${freelancerA.token}`)
        .send({
            title: "Website Development",
            description:
                "I will create a professional responsive website for your business.",
            category: "Web Development",
            price: 2500,
            deliveryDays: 5
        });

    expect(gigResponse.status).toBe(201);

    // Step 4: Client books Freelancer A's gig.
    const bookingResponse = await request(app)
        .post("/api/bookings")
        .set("Authorization", `Bearer ${client.token}`)
        .send({
            gigId: gigResponse.body.data.gig._id
        });

    expect(bookingResponse.status).toBe(201);

    // Step 5: Freelancer B requests their income.
    const response = await request(app)
        .get("/api/transactions/income")
        .set("Authorization", `Bearer ${freelancerB.token}`);

    // Step 6: Freelancer B must have zero income.
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);

    const income = response.body.data.income;

    expect(income.totalIncome).toBe(0);
    expect(income.completedTransactions).toBe(0);
    expect(income.refundedTransactions).toBe(0);
    expect(income.refundedAmount).toBe(0);

    // Step 7: Verify Freelancer A still has their income.
    const ownerResponse = await request(app)
        .get("/api/transactions/income")
        .set("Authorization", `Bearer ${freelancerA.token}`);

    expect(ownerResponse.status).toBe(200);

    expect(ownerResponse.body.data.income.totalIncome)
        .toBe(2500);

    expect(ownerResponse.body.data.income.completedTransactions)
        .toBe(1);
});

it("rejects freelancer income requests without authentication", async () => {

    const response = await request(app)
        .get("/api/transactions/income");

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
});



});


});
