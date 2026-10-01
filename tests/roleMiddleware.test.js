const express = require("express");
const request = require("supertest");

const authorizeRoles = require("../middleware/roleMiddleware");

describe("Role-Based Authorization Middleware", () => {

    let app;

    beforeAll(() => {
        app = express();

        // Simulate an authenticated freelancer
        app.get(
            "/freelancer",
            (req, res, next) => {
                req.user = {
                    id: "12345",
                    role: "freelancer"
                };
                next();
            },
            authorizeRoles("freelancer"),
            (req, res) => {
                res.status(200).json({
                    success: true,
                    message: "Access granted."
                });
            }
        );

        // Simulate an authenticated client
        app.get(
            "/client",
            (req, res, next) => {
                req.user = {
                    id: "67890",
                    role: "client"
                };
                next();
            },
            authorizeRoles("freelancer"),
            (req, res) => {
                res.status(200).json({
                    success: true,
                    message: "Access granted."
                });
            }
        );

        // Simulate a request without an authenticated user
        app.get(
            "/no-user",
            authorizeRoles("freelancer"),
            (req, res) => {
                res.status(200).json({
                    success: true
                });
            }
        );
    });

    test("should allow freelancer to access freelancer route", async () => {
        const response = await request(app)
            .get("/freelancer");

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.message).toBe("Access granted.");
    });

    test("should reject client from freelancer route", async () => {
        const response = await request(app)
            .get("/client");

        expect(response.statusCode).toBe(403);
        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe(
            "You do not have permission to access this resource."
        );
    });

    test("should reject request when authenticated user is missing", async () => {
        const response = await request(app)
            .get("/no-user");

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe(
            "Authentication required."
        );
    });

});