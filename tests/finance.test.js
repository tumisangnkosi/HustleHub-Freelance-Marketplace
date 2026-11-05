const request = require("supertest");
const app = require("../server");

// Register a test user and return their details and JWT.
const registerUser = async (role, email) => {
    const response = await request(app)
        .post("/api/auth/register")
        .send({
            fullName: "Finance Test User",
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

// Freelancer creates a gig and returns its id.
const createGig = async (token, title, price) => {
    const response = await request(app)
        .post("/api/gigs")
        .set("Authorization", `Bearer ${token}`)
        .send({
            title,
            description:
                "I will deliver this service to a professional standard.",
            category: "Web Development",
            price,
            deliveryDays: 5
        });

    expect(response.status).toBe(201);

    return response.body.data.gig._id;
};

// Client books a gig and returns the booking id.
const bookGig = async (token, gigId) => {
    const response = await request(app)
        .post("/api/bookings")
        .set("Authorization", `Bearer ${token}`)
        .send({ gigId });

    expect(response.status).toBe(201);

    return response.body.data.booking._id;
};

describe("Finance API", () => {

    describe("GET /api/finance/summary", () => {

        it("returns zeros for a freelancer with no income", async () => {
            const freelancer = await registerUser(
                "freelancer",
                "finance.empty.freelancer@example.com"
            );

            const response = await request(app)
                .get("/api/finance/summary")
                .set("Authorization", `Bearer ${freelancer.token}`);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);

            const summary = response.body.data.summary;

            expect(summary.grossIncome).toBe(0);
            expect(summary.estimatedTax).toBe(0);
            expect(summary.netIncome).toBe(0);
            expect(summary.effectiveTaxRate).toBe(0);
            expect(summary.completedTransactions).toBe(0);
            expect(summary.monthlyIncome).toEqual([]);
            expect(summary.taxYear.label).toBe("2026/27");
            expect(summary.assumptions.length).toBeGreaterThan(0);
        });

        it("calculates gross income, tax and net income", async () => {
            const freelancer = await registerUser(
                "freelancer",
                "finance.tax.freelancer@example.com"
            );
            const client = await registerUser(
                "client",
                "finance.tax.client@example.com"
            );

            const gigId = await createGig(
                freelancer.token,
                "Enterprise Website Build",
                300000
            );
            await bookGig(client.token, gigId);

            const response = await request(app)
                .get("/api/finance/summary")
                .set("Authorization", `Bearer ${freelancer.token}`);

            expect(response.status).toBe(200);

            const summary = response.body.data.summary;

            // R44,118 + 26% of R54,900 = R58,392 - R17,820 rebate = R40,572
            expect(summary.grossIncome).toBe(300000);
            expect(summary.taxBeforeRebate).toBe(58392);
            expect(summary.rebateApplied).toBe(17820);
            expect(summary.estimatedTax).toBe(40572);
            expect(summary.netIncome).toBe(259428);
            expect(summary.effectiveTaxRate).toBe(13.52);
            expect(summary.marginalTaxRate).toBe(26);
            expect(summary.completedTransactions).toBe(1);

            // Monthly breakdown (used by the dashboard chart)
            expect(summary.monthlyIncome).toHaveLength(1);
            expect(summary.monthlyIncome[0].month)
                .toMatch(/^\d{4}-\d{2}$/);
            expect(summary.monthlyIncome[0].gross).toBe(300000);
            expect(summary.monthlyIncome[0].estimatedTax).toBe(40572);
            expect(summary.monthlyIncome[0].net).toBe(259428);
        });

        it("returns R0 tax for income below the tax-free threshold", async () => {
            const freelancer = await registerUser(
                "freelancer",
                "finance.low.freelancer@example.com"
            );
            const client = await registerUser(
                "client",
                "finance.low.client@example.com"
            );

            const gigId = await createGig(
                freelancer.token,
                "Logo Design",
                5000
            );
            await bookGig(client.token, gigId);

            const response = await request(app)
                .get("/api/finance/summary")
                .set("Authorization", `Bearer ${freelancer.token}`);

            expect(response.status).toBe(200);

            const summary = response.body.data.summary;

            expect(summary.grossIncome).toBe(5000);
            expect(summary.estimatedTax).toBe(0);
            expect(summary.netIncome).toBe(5000);
            expect(summary.effectiveTaxRate).toBe(0);
        });

        it("excludes refunded transactions from taxable income", async () => {
            const freelancer = await registerUser(
                "freelancer",
                "finance.refund.freelancer@example.com"
            );
            const client = await registerUser(
                "client",
                "finance.refund.client@example.com"
            );

            const gigA = await createGig(
                freelancer.token,
                "Website Development",
                200000
            );
            const gigB = await createGig(
                freelancer.token,
                "Mobile App Development",
                100000
            );

            await bookGig(client.token, gigA);
            const bookingB = await bookGig(client.token, gigB);

            // Client cancels the second booking -> simulated refund.
            const cancelResponse = await request(app)
                .patch(`/api/bookings/${bookingB}/status`)
                .set("Authorization", `Bearer ${client.token}`)
                .send({ status: "cancelled" });

            expect(cancelResponse.status).toBe(200);

            const response = await request(app)
                .get("/api/finance/summary")
                .set("Authorization", `Bearer ${freelancer.token}`);

            expect(response.status).toBe(200);

            const summary = response.body.data.summary;

            // 18% of R200,000 = R36,000 - R17,820 = R18,180
            expect(summary.grossIncome).toBe(200000);
            expect(summary.estimatedTax).toBe(18180);
            expect(summary.netIncome).toBe(181820);
            expect(summary.completedTransactions).toBe(1);
            expect(summary.refundedTransactions).toBe(1);
            expect(summary.refundedAmount).toBe(100000);
        });

        it("only shows the logged-in freelancer's own income", async () => {
            const freelancerA = await registerUser(
                "freelancer",
                "finance.owner.freelancer@example.com"
            );
            const freelancerB = await registerUser(
                "freelancer",
                "finance.other.freelancer@example.com"
            );
            const client = await registerUser(
                "client",
                "finance.privacy.client@example.com"
            );

            const gigId = await createGig(
                freelancerA.token,
                "SEO Optimisation",
                8000
            );
            await bookGig(client.token, gigId);

            const otherResponse = await request(app)
                .get("/api/finance/summary")
                .set("Authorization", `Bearer ${freelancerB.token}`);

            expect(otherResponse.status).toBe(200);
            expect(otherResponse.body.data.summary.grossIncome).toBe(0);

            const ownerResponse = await request(app)
                .get("/api/finance/summary")
                .set("Authorization", `Bearer ${freelancerA.token}`);

            expect(ownerResponse.status).toBe(200);
            expect(ownerResponse.body.data.summary.grossIncome).toBe(8000);
        });

        it("prevents clients from accessing the finance summary", async () => {
            const client = await registerUser(
                "client",
                "finance.forbidden.client@example.com"
            );

            const response = await request(app)
                .get("/api/finance/summary")
                .set("Authorization", `Bearer ${client.token}`);

            expect(response.status).toBe(403);
            expect(response.body.success).toBe(false);
        });

        it("rejects requests without authentication", async () => {
            const response = await request(app)
                .get("/api/finance/summary");

            expect(response.status).toBe(401);
            expect(response.body.success).toBe(false);
        });
    });
});