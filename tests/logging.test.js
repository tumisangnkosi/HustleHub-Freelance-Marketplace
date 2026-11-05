const request = require("supertest");
const app = require("../server");
const logger = require("../utils/logger");

// Register a test user and return their details and JWT.
const registerUser = async (role, email) => {
    const response = await request(app)
        .post("/api/auth/register")
        .send({
            fullName: "Logging Test User",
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

// Freelancer creates a gig, client books it. Returns booking details.
const createBookedGig = async (freelancer, client) => {
    const gigResponse = await request(app)
        .post("/api/gigs")
        .set("Authorization", `Bearer ${freelancer.token}`)
        .send({
            title: "Logging Test Gig",
            description:
                "I will deliver this service to a professional standard.",
            category: "Web Development",
            price: 1200,
            deliveryDays: 3
        });

    expect(gigResponse.status).toBe(201);

    const bookingResponse = await request(app)
        .post("/api/bookings")
        .set("Authorization", `Bearer ${client.token}`)
        .send({ gigId: gigResponse.body.data.gig._id });

    expect(bookingResponse.status).toBe(201);

    return {
        gigId: gigResponse.body.data.gig._id,
        bookingId: bookingResponse.body.data.booking._id
    };
};

describe("Security and system event logging", () => {

    let infoSpy;
    let warnSpy;

    beforeEach(() => {
        // The spies keep the real logger working; they only record calls.
        infoSpy = jest.spyOn(logger, "info");
        warnSpy = jest.spyOn(logger, "warn");
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it("logs a successful registration and login", async () => {
        await registerUser("freelancer", "logging.success@example.com");

        expect(infoSpy).toHaveBeenCalledWith(
            "User registered",
            expect.objectContaining({
                email: "logging.success@example.com",
                role: "freelancer"
            })
        );

        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: "logging.success@example.com",
                password: "Password123"
            });

        expect(response.status).toBe(200);

        expect(infoSpy).toHaveBeenCalledWith(
            "User logged in",
            expect.objectContaining({ role: "freelancer" })
        );
    });

    it("logs a failed login for a wrong password", async () => {
        await registerUser("client", "logging.wrongpass@example.com");

        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: "logging.wrongpass@example.com",
                password: "WrongPassword9"
            });

        expect(response.status).toBe(401);

        expect(warnSpy).toHaveBeenCalledWith(
            "Failed login attempt",
            expect.objectContaining({
                email: "logging.wrongpass@example.com",
                reason: "invalid_password"
            })
        );
    });

    it("logs a failed login for an unknown email", async () => {
        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: "logging.nobody@example.com",
                password: "Password123"
            });

        expect(response.status).toBe(401);

        expect(warnSpy).toHaveBeenCalledWith(
            "Failed login attempt",
            expect.objectContaining({
                email: "logging.nobody@example.com",
                reason: "unknown_email"
            })
        );
    });

    it("never writes passwords or tokens to the log", async () => {
        const user = await registerUser(
            "freelancer",
            "logging.secrets@example.com"
        );

        await request(app)
            .post("/api/auth/login")
            .send({
                email: "logging.secrets@example.com",
                password: "WrongPassword9"
            });

        await request(app)
            .get("/api/auth/profile")
            .set("Authorization", `Bearer ${user.token}`);

        const everything = JSON.stringify([
            ...infoSpy.mock.calls,
            ...warnSpy.mock.calls
        ]);

        expect(everything).not.toContain("Password123");
        expect(everything).not.toContain("WrongPassword9");
        expect(everything).not.toContain(user.token);
    });

    it("logs the booking and the transaction", async () => {
        const freelancer = await registerUser(
            "freelancer",
            "logging.booking.freelancer@example.com"
        );
        const client = await registerUser(
            "client",
            "logging.booking.client@example.com"
        );

        const { bookingId } = await createBookedGig(freelancer, client);

        expect(infoSpy).toHaveBeenCalledWith(
            "Booking created",
            expect.objectContaining({
                bookingId,
                clientId: client.user.id,
                freelancerId: freelancer.user.id,
                amount: 1200
            })
        );

        expect(infoSpy).toHaveBeenCalledWith(
            "Transaction recorded",
            expect.objectContaining({
                bookingId,
                amount: 1200,
                status: "completed",
                paymentMethod: "simulated"
            })
        );
    });

    it("logs a refund when a booking is cancelled", async () => {
        const freelancer = await registerUser(
            "freelancer",
            "logging.refund.freelancer@example.com"
        );
        const client = await registerUser(
            "client",
            "logging.refund.client@example.com"
        );

        const { bookingId } = await createBookedGig(freelancer, client);

        const response = await request(app)
            .patch(`/api/bookings/${bookingId}/status`)
            .set("Authorization", `Bearer ${client.token}`)
            .send({ status: "cancelled" });

        expect(response.status).toBe(200);

        expect(infoSpy).toHaveBeenCalledWith(
            "Transaction refunded",
            expect.objectContaining({
                bookingId,
                amount: 1200,
                status: "refunded"
            })
        );
    });

    it("logs an access-control failure (client on a freelancer route)", async () => {
        const client = await registerUser(
            "client",
            "logging.rbac.client@example.com"
        );

        const response = await request(app)
            .get("/api/finance/summary")
            .set("Authorization", `Bearer ${client.token}`);

        expect(response.status).toBe(403);

        expect(warnSpy).toHaveBeenCalledWith(
            "Access denied: insufficient role",
            expect.objectContaining({
                userId: client.user.id,
                role: "client"
            })
        );
    });

    it("logs a rejected authentication attempt", async () => {
        const response = await request(app)
            .get("/api/transactions/my")
            .set("Authorization", "Bearer not-a-real-token");

        expect(response.status).toBe(401);

        expect(warnSpy).toHaveBeenCalledWith(
            "Authentication rejected",
            expect.objectContaining({ reason: "invalid_token" })
        );
    });

    it("logs errors and returns the real route name for unknown routes", async () => {
        const response = await request(app)
            .get("/api/this-route-does-not-exist");

        expect(response.status).toBe(404);
        expect(response.body.message).toBe(
            "Route /api/this-route-does-not-exist not found."
        );

        expect(warnSpy).toHaveBeenCalledWith(
            "Route /api/this-route-does-not-exist not found.",
            expect.objectContaining({ statusCode: 404 })
        );
    });
});