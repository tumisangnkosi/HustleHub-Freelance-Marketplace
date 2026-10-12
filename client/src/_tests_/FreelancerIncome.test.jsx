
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

describe("FreelancerIncome page", () => {

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("displays the freelancer's simulated income summary", async () => {
        api.get.mockResolvedValue({
            data: {
                data: {
                    income: {
                        totalIncome: 4000,
                        completedTransactions: 2,
                        refundedTransactions: 1,
                        refundedAmount: 1500
                    }
                }
            }
        });

        render(
            <MemoryRouter>
                <FreelancerIncome />
            </MemoryRouter>
        );

        expect(api.get).toHaveBeenCalledWith("/transactions/income");

        expect(
            await screen.findByText("Non-refunded Simulated Revenue")
        ).toBeInTheDocument();


expect(
    screen.getByText((text) =>
        text.replace(/\s/g, "") === "R4000"
    )
).toBeInTheDocument();

expect(
    screen.getByText((text) =>
        text.replace(/\s/g, "") === "R1500"
    )
).toBeInTheDocument();

        expect(screen.getByText("Completed Simulated Transactions")).toBeInTheDocument();
        expect(screen.getByText("Refunded Transactions")).toBeInTheDocument();
    });

    it("displays an error when the income API fails", async () => {
        api.get.mockRejectedValue({
            response: {
                status: 500,
                data: {
                    message: "Unable to retrieve income."
                }
            }
        });

        render(
            <MemoryRouter>
                <FreelancerIncome />
            </MemoryRouter>
        );

        expect(
            await screen.findByText("Unable to retrieve income.")
        ).toBeInTheDocument();

        expect(
            screen.queryByText("Non-refunded Simulated Revenue")
        ).not.toBeInTheDocument();
    });
});
