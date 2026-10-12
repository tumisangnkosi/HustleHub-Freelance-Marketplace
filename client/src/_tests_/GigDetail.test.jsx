
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import GigDetail from "../pages/GigDetail";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

// Mock the API so no real backend is required.
vi.mock("../api/axios", () => ({
    default: {
        get: vi.fn(),
        post: vi.fn()
    }
}));

// Mock the logged-in user.
vi.mock("../context/AuthContext", () => ({
    useAuth: vi.fn()
}));

const sampleGig = {
    _id: "507f1f77bcf86cd799439011",
    title: "Website Development",
    description: "Professional website development services.",
    category: "Web Development",
    price: 2500,
    deliveryDays: 7,
    freelancer: {
        fullName: "Test Freelancer"
    }
};

describe("GigDetail booking", () => {

    beforeEach(() => {
        vi.clearAllMocks();

        api.get.mockResolvedValue({
            data: {
                data: {
                    gig: sampleGig
                }
            }
        });
    });

    it("allows a client to book a gig successfully", async () => {

        useAuth.mockReturnValue({
            user: {
                id: "client123",
                role: "client",
                fullName: "Test Client"
            }
        });

        // Simulate a successful booking API response.
        api.post.mockResolvedValue({
            status: 201,
            data: {
                success: true,
                data: {
                    booking: {
                        _id: "booking123",
                        status: "pending"
                    }
                }
            }
        });

        const user = userEvent.setup();

        render(
            <MemoryRouter initialEntries={["/gigs/507f1f77bcf86cd799439011"]}>
                <Routes>
                    <Route path="/gigs/:id" element={<GigDetail />} />
                </Routes>
            </MemoryRouter>
        );

        // Wait until the gig has loaded.
        expect(
            await screen.findByText("Website Development")
        ).toBeInTheDocument();

        // Click Book Gig.
        await user.click(
            screen.getByRole("button", { name: "Book Gig" })
        );

        // Verify the correct API endpoint and payload.
        expect(api.post).toHaveBeenCalledWith(
            "/bookings",
            { gigId: sampleGig._id }
        );

        // Verify the success message appears.
        expect(
            await screen.findByText("Booking created successfully!")
        ).toBeInTheDocument();

        // Verify the booking history link is displayed.
        expect(
            screen.getByRole("link", { name: "View My Bookings" })
        ).toHaveAttribute("href", "/bookings");

        // Prevent another booking from being submitted.
        expect(
            screen.queryByRole("button", { name: "Book Gig" })
        ).not.toBeInTheDocument();
    });

it("shows an error when booking creation fails", async () => {
    useAuth.mockReturnValue({
        user: {
            id: "client123",
            role: "client",
            fullName: "Test Client"
        }
    });

    // Simulate the backend rejecting the booking.
    api.post.mockRejectedValue({
        response: {
            status: 429,
            data: {
                message: "Too many booking requests."
            }
        }
    });

    const user = userEvent.setup();

    render(
        <MemoryRouter
            initialEntries={["/gigs/507f1f77bcf86cd799439011"]}
        >
            <Routes>
                <Route
                    path="/gigs/:id"
                    element={<GigDetail />}
                />
            </Routes>
        </MemoryRouter>
    );

    // Wait for the gig to load.
    expect(
        await screen.findByText("Website Development")
    ).toBeInTheDocument();

    // Click Book Gig.
    await user.click(
        screen.getByRole("button", { name: "Book Gig" })
    );

    // Verify the correct booking request was attempted.
    expect(api.post).toHaveBeenCalledWith(
        "/bookings",
        { gigId: sampleGig._id }
    );

    // Verify the rate-limit error is displayed.
    expect(
        await screen.findByText(
            "Too many booking requests. Please try again later."
        )
    ).toBeInTheDocument();

    // No false success confirmation.
    expect(
        screen.queryByText("Booking created successfully!")
    ).not.toBeInTheDocument();

    // The client can retry after the error.
    expect(
        screen.getByRole("button", { name: "Book Gig" })
    ).toBeEnabled();
});

it("does not allow freelancers to book gigs", async () => {
    useAuth.mockReturnValue({
        user: {
            id: "freelancer123",
            role: "freelancer",
            fullName: "Test Freelancer"
        }
    });

    render(
        <MemoryRouter
            initialEntries={["/gigs/507f1f77bcf86cd799439011"]}
        >
            <Routes>
                <Route
                    path="/gigs/:id"
                    element={<GigDetail />}
                />
            </Routes>
        </MemoryRouter>
    );

    // Wait until the gig information loads.
    expect(
        await screen.findByText("Website Development")
    ).toBeInTheDocument();

    // Freelancers must not see the Book Gig button.
    expect(
        screen.queryByRole("button", { name: "Book Gig" })
    ).not.toBeInTheDocument();

    // No booking request should be sent.
    expect(api.post).not.toHaveBeenCalled();
});

it("asks logged-out visitors to log in before booking", async () => {
    // Simulate a visitor who is not authenticated.
    useAuth.mockReturnValue({
        user: null
    });

    render(
        <MemoryRouter
            initialEntries={["/gigs/507f1f77bcf86cd799439011"]}
        >
            <Routes>
                <Route
                    path="/gigs/:id"
                    element={<GigDetail />}
                />
            </Routes>
        </MemoryRouter>
    );

    // Wait until the gig information loads.
    expect(
        await screen.findByText("Website Development")
    ).toBeInTheDocument();

    // Visitors cannot see the booking button.
    expect(
        screen.queryByRole("button", { name: "Book Gig" })
    ).not.toBeInTheDocument();

    // Visitors should see a login link.
    expect(
        screen.getByRole("link", {
            name: "Log in as a client"
        })
    ).toHaveAttribute("href", "/login");

    // No booking request should be submitted.
    expect(api.post).not.toHaveBeenCalled();
});

});
