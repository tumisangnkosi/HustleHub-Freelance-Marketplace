
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import MyTransactions from "../pages/MyTransactions";
import api from "../api/axios";

// Mock Axios so tests don't need the real backend.
vi.mock("../api/axios", () => ({
    default: {
        get: vi.fn()
    }
}));

const sampleTransaction = {
    _id: "507f1f77bcf86cd799439011",
    booking: {
        gig: {
            title: "Website Development"
        }
    },
    amount: 2500,
    status: "completed",
    paymentMethod: "simulated",
    createdAt: "2026-10-12T10:00:00.000Z"
};

describe("MyTransactions page", () => {

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("displays the user's transaction history", async () => {
        api.get.mockResolvedValue({
            data: {
                data: {
                    transactions: [sampleTransaction]
                }
            }
        });

        render(
            <MemoryRouter>
                <MyTransactions />
            </MemoryRouter>
        );

        // Verify the correct API endpoint is called.
        expect(api.get).toHaveBeenCalledWith("/transactions/my");

        // Verify transaction details are displayed.
        expect(
            await screen.findByText("Website Development")
        ).toBeInTheDocument();

        expect(screen.getByText("R2500")).toBeInTheDocument();
        expect(screen.getByText("completed")).toBeInTheDocument();
        expect(screen.getByText("simulated")).toBeInTheDocument();

        expect(
            screen.getByRole("link", { name: "Back to Bookings" })
        ).toHaveAttribute("href", "/bookings");
    });

    it("displays an empty message when no transactions exist", async () => {
        api.get.mockResolvedValue({
            data: {
                data: {
                    transactions: []
                }
            }
        });

        render(
            <MemoryRouter>
                <MyTransactions />
            </MemoryRouter>
        );

        expect(
            await screen.findByText("You have no transactions yet.")
        ).toBeInTheDocument();

        expect(
            screen.queryByText("Website Development")
        ).not.toBeInTheDocument();
    });

    it("displays an error when transaction history cannot be loaded", async () => {
        api.get.mockRejectedValue({
            response: {
                status: 500,
                data: {
                    message: "Unable to retrieve transactions."
                }
            }
        });

        render(
            <MemoryRouter>
                <MyTransactions />
            </MemoryRouter>
        );

        expect(
            await screen.findByText("Unable to retrieve transactions.")
        ).toBeInTheDocument();

        expect(
            screen.queryByText("Website Development")
        ).not.toBeInTheDocument();
    });

});
