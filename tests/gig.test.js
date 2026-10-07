const request = require("supertest");
const app = require("../server");
const User = require("../models/User");
const Gig = require("../models/Gig");

// Helper: register a user and return { user, token }
const registerUser = async (overrides = {}) => {
    const payload = {
        fullName: "Test User",
        email: `user_${Date.now()}_${Math.random()}@example.com`,
        password: "Password123",
        role: "freelancer",
        ...overrides
    };
    const res = await request(app).post("/api/auth/register").send(payload);
    return { user: res.body.data.user, token: res.body.data.token };
};

const validGig = {
    title: "Build a responsive landing page",
    description: "I will build a fully responsive landing page using React and Tailwind.",
    category: "Web Development",
    price: 2500,
    deliveryDays: 5
};

describe("Gig API", () => {
    describe("POST /api/gigs", () => {
        it("creates a gig when authenticated as freelancer", async () => {
            const { token } = await registerUser();

            const res = await request(app)
                .post("/api/gigs")
                .set("Authorization", `Bearer ${token}`)
                .send(validGig);

            expect(res.status).toBe(201);
            expect(res.body.success).toBe(true);
            expect(res.body.data.gig).toMatchObject({
                title: validGig.title,
                category: validGig.category,
                price: validGig.price,
                deliveryDays: validGig.deliveryDays
            });
        });

        it("rejects unauthenticated requests", async () => {
            const res = await request(app).post("/api/gigs").send(validGig);
            expect(res.status).toBe(401);
        });

        it("rejects clients (RBAC)", async () => {
            const { token } = await registerUser({
                role: "client",
                email: `client_${Date.now()}@example.com`
            });

            const res = await request(app)
                .post("/api/gigs")
                .set("Authorization", `Bearer ${token}`)
                .send(validGig);

            expect(res.status).toBe(403);
        });

        it("rejects invalid payload", async () => {
            const { token } = await registerUser();

            const res = await request(app)
                .post("/api/gigs")
                .set("Authorization", `Bearer ${token}`)
                .send({
                    title: "x",
                    description: "short",
                    category: "Nope",
                    price: -5,
                    deliveryDays: 0
                });

            expect(res.status).toBe(422);
            expect(res.body.errors.length).toBeGreaterThan(0);
        });

        it("rejects javascript: URL in imageUrl", async () => {
            const { token } = await registerUser();

            const res = await request(app)
                .post("/api/gigs")
                .set("Authorization", `Bearer ${token}`)
                .send({ ...validGig, imageUrl: "javascript:alert(1)" });

            expect(res.status).toBe(422);
        });
    });

    describe("GET /api/gigs", () => {
        it("returns an empty list when no gigs exist", async () => {
            const res = await request(app).get("/api/gigs");
            expect(res.status).toBe(200);
            expect(res.body.data.gigs).toEqual([]);
        });

        it("lists all gigs publicly", async () => {
            const { token } = await registerUser();
            await request(app)
                .post("/api/gigs")
                .set("Authorization", `Bearer ${token}`)
                .send(validGig);

            const res = await request(app).get("/api/gigs");
            expect(res.status).toBe(200);
            expect(res.body.data.gigs.length).toBe(1);
        });

        it("filters by category", async () => {
            const { token } = await registerUser();
            await request(app)
                .post("/api/gigs")
                .set("Authorization", `Bearer ${token}`)
                .send(validGig);

            const res = await request(app).get("/api/gigs?category=Writing");
            expect(res.body.data.gigs.length).toBe(0);
        });

        it("returns only the current freelancer's gigs when ?mine=true", async () => {
            const { token: tokenA } = await registerUser();
            const { token: tokenB } = await registerUser({
                email: `b_${Date.now()}@example.com`
            });

            await request(app)
                .post("/api/gigs")
                .set("Authorization", `Bearer ${tokenA}`)
                .send(validGig);

            const res = await request(app)
                .get("/api/gigs?mine=true")
                .set("Authorization", `Bearer ${tokenA}`);

            expect(res.body.data.gigs.length).toBe(1);

            const resB = await request(app)
                .get("/api/gigs?mine=true")
                .set("Authorization", `Bearer ${tokenB}`);

            expect(resB.body.data.gigs.length).toBe(0);
        });
    });

    describe("GET /api/gigs/:id", () => {
        it("returns a gig by id", async () => {
            const { token } = await registerUser();
            const createRes = await request(app)
                .post("/api/gigs")
                .set("Authorization", `Bearer ${token}`)
                .send(validGig);

            const id = createRes.body.data.gig._id;
            const res = await request(app).get(`/api/gigs/${id}`);
            expect(res.status).toBe(200);
            expect(res.body.data.gig._id).toBe(id);
        });

        it("returns 422 for malformed id", async () => {
            const res = await request(app).get("/api/gigs/notanid");
            expect(res.status).toBe(422);
        });

        it("returns 404 for valid but non-existent id", async () => {
            const res = await request(app).get(
                "/api/gigs/507f1f77bcf86cd799439011"
            );
            expect(res.status).toBe(404);
        });
    });

    describe("PUT /api/gigs/:id", () => {
        it("allows the owner to update", async () => {
            const { token } = await registerUser();
            const createRes = await request(app)
                .post("/api/gigs")
                .set("Authorization", `Bearer ${token}`)
                .send(validGig);

            const id = createRes.body.data.gig._id;

            const res = await request(app)
                .put(`/api/gigs/${id}`)
                .set("Authorization", `Bearer ${token}`)
                .send({ price: 3000 });

            expect(res.status).toBe(200);
            expect(res.body.data.gig.price).toBe(3000);
        });

        it("forbids another freelancer from updating", async () => {
            const { token: tokenA } = await registerUser();
            const { token: tokenB } = await registerUser({
                email: `other_${Date.now()}@example.com`
            });

            const createRes = await request(app)
                .post("/api/gigs")
                .set("Authorization", `Bearer ${tokenA}`)
                .send(validGig);

            const id = createRes.body.data.gig._id;

            const res = await request(app)
                .put(`/api/gigs/${id}`)
                .set("Authorization", `Bearer ${tokenB}`)
                .send({ price: 9999 });

            expect(res.status).toBe(403);
        });

        it("ignores attempts to change freelancer via body (mass-assignment)", async () => {
            const { token } = await registerUser();
            const createRes = await request(app)
                .post("/api/gigs")
                .set("Authorization", `Bearer ${token}`)
                .send(validGig);

            const id = createRes.body.data.gig._id;

            const res = await request(app)
                .put(`/api/gigs/${id}`)
                .set("Authorization", `Bearer ${token}`)
                .send({ freelancer: "507f1f77bcf86cd799439011" });

            expect(res.status).toBe(200);
            expect(res.body.data.gig.freelancer.toString()).not.toBe(
                "507f1f77bcf86cd799439011"
            );
        });
    });

    describe("DELETE /api/gigs/:id", () => {
        it("allows the owner to delete", async () => {
            const { token } = await registerUser();
            const createRes = await request(app)
                .post("/api/gigs")
                .set("Authorization", `Bearer ${token}`)
                .send(validGig);

            const id = createRes.body.data.gig._id;

            const res = await request(app)
                .delete(`/api/gigs/${id}`)
                .set("Authorization", `Bearer ${token}`);

            expect(res.status).toBe(200);

            const check = await Gig.findById(id);
            expect(check).toBeNull();
        });

        it("forbids another freelancer from deleting", async () => {
            const { token: tokenA } = await registerUser();
            const { token: tokenB } = await registerUser({
                email: `other2_${Date.now()}@example.com`
            });

            const createRes = await request(app)
                .post("/api/gigs")
                .set("Authorization", `Bearer ${tokenA}`)
                .send(validGig);

            const id = createRes.body.data.gig._id;

            const res = await request(app)
                .delete(`/api/gigs/${id}`)
                .set("Authorization", `Bearer ${tokenB}`);

            expect(res.status).toBe(403);
        });
    });
});