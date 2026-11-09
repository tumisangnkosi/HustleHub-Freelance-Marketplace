import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import FreelancerIncome from "../pages/FreelancerIncome";
import api from "../api/axios";

vi.mock("../api/axios", () => ({
    default: {
        get: vi.fn()
    }
}));

const mockSummary = {
    taxYear: {
        label: "2026/27",
        startsOn: "2026-03-01",
        endsOn: "2027-02-28"
    },
    grossIncome: 4000,
    estimatedTax: 400,
    netIncome: 3600,
    effectiveTaxRate: 10,
    marginalTaxRate: 18,
    completedTransactions: 2,
    refundedTransactions: 1,
    refundedAmount: 1500,
    monthlyIncome: [
        { month: "2026-08", gross: 4000, estimatedTax: 400, net: 3600, transactions: 2 }
    ],
    assumptions: ["This is a test tax assumption."]
};

describe("FreelancerIncome page", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("displays the freelancer finance summary and monthly chart", async () => {
        api.get.mockResolvedValue({
            data: {
                data: {
                    summary: mockSummary
                }
            }
        });

        render(
            <MemoryRouter>
                <FreelancerIncome />
            </MemoryRouter>
        );

        expect(api.get).toHaveBeenCalledWith("/finance/summary");

        expect(await screen.findByText("Gross Income")).toBeInTheDocument();
        expect(screen.getByText("Estimated Tax")).toBeInTheDocument();
        expect(screen.getByText("Net Income")).toBeInTheDocument();
        expect(screen.getByText("Completed Transactions")).toBeInTheDocument();
        expect(screen.getByText("Refunded Transactions")).toBeInTheDocument();
        expect(screen.getByRole("img", {
            name: "Monthly gross income and net income bar chart"
        })).toBeInTheDocument();
        expect(screen.getByText("Monthly Income Breakdown")).toBeInTheDocument();
        expect(screen.getByText("This is a test tax assumption.")).toBeInTheDocument();
    });

    it("displays an error when the finance API fails", async () => {
        api.get.mockRejectedValue({
            response: {
                status: 500,
                data: {
                    message: "Unable to retrieve finance summary."
                }
            }
        });

        render(
            <MemoryRouter>
                <FreelancerIncome />
            </MemoryRouter>
        );

        expect(
            await screen.findByText("Unable to retrieve finance summary.")
        ).toBeInTheDocument();

        expect(screen.queryByText("Gross Income")).not.toBeInTheDocument();
    });
});
