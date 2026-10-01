const request = require("supertest");
const app = require("../server");

describe("HustleHub API", () => {

    test("GET /api/health should return API health status", async () => {

        const response = await request(app)
            .get("/api/health");

        expect(response.statusCode).toBe(200);

        expect(response.body).toEqual({
            success: true,
            message: "HustleHub API is healthy!"
        });
    });

});