const express = require("express");
const request = require("supertest");

const validate = require("../middleware/validate");
const { registerRules } = require("../validators/authValidators");

describe("Registration Input Validation", () => {

    let app;

    beforeAll(() => {
        app = express();
        app.use(express.json());

        app.post(
            "/register",
            validate(registerRules),
            (req, res) => {
                res.status(200).json({
                    success: true,
                    data: req.body
                });
            }
        );
    });

    test("should accept valid registration input", async () => {
        const response = await request(app)
            .post("/register")
            .send({
                fullName: "Test Freelancer",
                email: "test@example.com",
                password: "Password123",
                role: "freelancer"
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
    });

    test("should reject invalid email address", async () => {
        const response = await request(app)
            .post("/register")
            .send({
                fullName: "Test User",
                email: "not-an-email",
                password: "Password123",
                role: "client"
            });

        expect(response.statusCode).toBe(422);
        expect(response.body.success).toBe(false);

        expect(response.body.errors).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    field: "email"
                })
            ])
        );
    });

    test("should reject password shorter than 8 characters", async () => {
        const response = await request(app)
            .post("/register")
            .send({
                fullName: "Test User",
                email: "test@example.com",
                password: "Pass1",
                role: "client"
            });

        expect(response.statusCode).toBe(422);

        expect(response.body.errors).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    field: "password"
                })
            ])
        );
    });

    test("should reject password without an uppercase letter", async () => {
        const response = await request(app)
            .post("/register")
            .send({
                fullName: "Test User",
                email: "test@example.com",
                password: "password123",
                role: "client"
            });

        expect(response.statusCode).toBe(422);

        expect(response.body.errors).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    field: "password"
                })
            ])
        );
    });

    test("should reject password without a number", async () => {
        const response = await request(app)
            .post("/register")
            .send({
                fullName: "Test User",
                email: "test@example.com",
                password: "Password",
                role: "client"
            });

        expect(response.statusCode).toBe(422);

        expect(response.body.errors).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    field: "password"
                })
            ])
        );
    });

    test("should reject an invalid user role", async () => {
        const response = await request(app)
            .post("/register")
            .send({
                fullName: "Test User",
                email: "test@example.com",
                password: "Password123",
                role: "admin"
            });

        expect(response.statusCode).toBe(422);

        expect(response.body.errors).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    field: "role"
                })
            ])
        );
    });

});