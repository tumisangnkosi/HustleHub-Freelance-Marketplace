const express = require("express");
const request = require("supertest");

const authRateLimiter = require("../middleware/authRateLimiter");

describe("Authentication Rate Limiter", () => {

    test("should block requests after too many failed authentication attempts", async () => {
        const app = express();

        app.post(
            "/login",
            authRateLimiter,
            (req, res) => {
                res.status(401).json({
                    success: false,
                    message: "Invalid credentials."
                });
            }
        );

        // First 10 failed attempts are allowed through.
        for (let i = 0; i < 10; i++) {
            const response = await request(app)
                .post("/login");

            expect(response.statusCode).toBe(401);
        }

        // The next attempt should be blocked by the rate limiter.
        const blockedResponse = await request(app)
            .post("/login");

        expect(blockedResponse.statusCode).toBe(429);
        expect(blockedResponse.body.success).toBe(false);
        expect(blockedResponse.body.message).toBe(
            "Too many authentication attempts. Please try again later."
        );
    });

});