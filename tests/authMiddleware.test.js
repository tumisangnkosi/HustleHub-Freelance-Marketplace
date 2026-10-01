const express = require("express");
const request = require("supertest");
const jwt = require("jsonwebtoken");

const authMiddleware = require("../middleware/authMiddleware");

describe("JWT Authentication Middleware", () => {

    let app;

    beforeAll(() => {
        process.env.JWT_SECRET = "test-secret";
        process.env.JWT_ISSUER = "hustlehub-api";
        process.env.JWT_AUDIENCE = "hustlehub-users";

        app = express();

        app.get("/protected", authMiddleware, (req, res) => {
            res.status(200).json({
                success: true,
                user: req.user
            });
        });
    });

    test("should reject request without authentication token", async () => {
        const response = await request(app)
            .get("/protected");

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe(
            "Authentication required."
        );
    });

    test("should reject invalid authentication format", async () => {
        const response = await request(app)
            .get("/protected")
            .set("Authorization", "InvalidToken");

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe(
            "Invalid authentication format."
        );
    });

    test("should reject invalid JWT", async () => {
        const response = await request(app)
            .get("/protected")
            .set("Authorization", "Bearer invalid-token");

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe(
            "Invalid authentication token."
        );
    });

    test("should allow request with valid JWT", async () => {
        const token = jwt.sign(
            {
                id: "12345",
                role: "freelancer"
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1h",
                issuer: process.env.JWT_ISSUER,
                audience: process.env.JWT_AUDIENCE
            }
        );

        const response = await request(app)
            .get("/protected")
            .set("Authorization", `Bearer ${token}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.user.id).toBe("12345");
        expect(response.body.user.role).toBe("freelancer");
    });

    test("should reject expired JWT", async () => {
        const token = jwt.sign(
            {
                id: "12345",
                role: "freelancer"
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "-1s",
                issuer: process.env.JWT_ISSUER,
                audience: process.env.JWT_AUDIENCE
            }
        );

        const response = await request(app)
            .get("/protected")
            .set("Authorization", `Bearer ${token}`);

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe(
            "Authentication token has expired."
        );
    });

    test("should verify token using default issuer and audience", async () => {
        const originalIssuer = process.env.JWT_ISSUER;
        const originalAudience = process.env.JWT_AUDIENCE;

        try {
            delete process.env.JWT_ISSUER;
            delete process.env.JWT_AUDIENCE;

            const token = jwt.sign(
                {
                    id: "12345",
                    role: "freelancer"
                },
                process.env.JWT_SECRET,
                {
                    expiresIn: "1h",
                    issuer: "hustlehub-api",
                    audience: "hustlehub-users"
                }
            );

            const response = await request(app)
                .get("/protected")
                .set("Authorization", `Bearer ${token}`);

            expect(response.statusCode).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.user.id).toBe("12345");
        } finally {
            if (originalIssuer === undefined) {
                delete process.env.JWT_ISSUER;
            } else {
                process.env.JWT_ISSUER = originalIssuer;
            }

            if (originalAudience === undefined) {
                delete process.env.JWT_AUDIENCE;
            } else {
                process.env.JWT_AUDIENCE = originalAudience;
            }
        }
    });

});