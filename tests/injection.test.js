const request = require("supertest");
const app = require("../server");

// Register a test user and return their details and JWT.
const registerUser = async (role, email, fullName = "Injection Test User") => {
    const response = await request(app)
        .post("/api/auth/register")
        .send({
            fullName,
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

describe("Injection and XSS protection", () => {

    describe("NoSQL injection", () => {

        it("rejects a MongoDB operator object in the login email", async () => {
            await registerUser("client", "injection.victim@example.com");

            // Classic NoSQL injection: {"email": {"$gt": ""}} matches ANY user.
            const response = await request(app)
                .post("/api/auth/login")
                .send({
                    email: { $gt: "" },
                    password: "Password123"
                });

            expect(response.status).not.toBe(200);
            expect(response.body.success).toBe(false);
            expect(response.body.data).toBeUndefined();
        });

        it("rejects a MongoDB operator object in the login password", async () => {
            await registerUser("client", "injection.password@example.com");

            const response = await request(app)
                .post("/api/auth/login")
                .send({
                    email: "injection.password@example.com",
                    password: { $ne: "" }
                });

            expect(response.status).not.toBe(200);
            expect(response.body.success).toBe(false);
        });

        it("ignores operator keys in query-string filters", async () => {
            const freelancer = await registerUser(
                "freelancer",
                "injection.gigs@example.com"
            );

            await request(app)
                .post("/api/gigs")
                .set("Authorization", `Bearer ${freelancer.token}`)
                .send({
                    title: "Injection Test Gig",
                    description:
                        "I will deliver this service to a professional standard.",
                    category: "Web Development",
                    price: 1000,
                    deliveryDays: 3
                });

            // If the operator were honoured, this would EXCLUDE the gig.
            const response = await request(app)
                .get("/api/gigs")
                .query("category[$ne]=Web Development");

            expect(response.status).toBe(200);
            expect(response.body.data.pagination.total).toBe(1);
        });

        it("rejects a non-string gig id when booking", async () => {
            const client = await registerUser(
                "client",
                "injection.booking@example.com"
            );

            const response = await request(app)
                .post("/api/bookings")
                .set("Authorization", `Bearer ${client.token}`)
                .send({ gigId: { $ne: null } });

            expect(response.status).toBe(422);
            expect(response.body.success).toBe(false);
        });
    });

    describe("Cross-site scripting (XSS)", () => {

        it("escapes HTML in the registered full name", async () => {
            const { user } = await registerUser(
                "freelancer",
                "xss.name@example.com",
                "<script>alert(1)</script>"
            );

            expect(user.fullName).not.toContain("<script>");
            expect(user.fullName).toContain("&lt;script&gt;");
        });

        it("rejects javascript: URLs in a gig image", async () => {
            const freelancer = await registerUser(
                "freelancer",
                "xss.image@example.com"
            );

            const response = await request(app)
                .post("/api/gigs")
                .set("Authorization", `Bearer ${freelancer.token}`)
                .send({
                    title: "XSS Image Gig",
                    description:
                        "I will deliver this service to a professional standard.",
                    category: "Web Development",
                    price: 1000,
                    deliveryDays: 3,
                    imageUrl: "javascript:alert(1)"
                });

            expect(response.status).toBe(422);
        });

        it("serves API data as JSON with browser protection headers", async () => {
            const response = await request(app).get("/api/gigs");

            expect(response.headers["content-type"])
                .toContain("application/json");
            expect(response.headers["x-content-type-options"])
                .toBe("nosniff");
            expect(response.headers["content-security-policy"])
                .toContain("script-src 'self'");
        });
    });
});