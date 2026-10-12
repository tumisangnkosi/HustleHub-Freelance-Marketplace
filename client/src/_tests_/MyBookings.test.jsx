
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import MyBookings from "../pages/MyBookings";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

// Mock the API so tests don't require the real backend.
vi.mock("../api/axios", () => ({
    default: {
        get: vi.fn(),
        patch: vi.fn()
    }
}));

// Mock authentication to control the user role.
vi.mock("../context/AuthContext", () => ({
    useAuth: vi.fn()
}));

const sampleBooking = {
    _id: "507f1f77bcf86cd799439011",
    gig: {
        title: "Website Development"
    },
    client: {
        fullName: "Test Client"
    },
    freelancer: {
        fullName: "Test Freelancer"
    },
    amount: 2500,
    status: "pending",
    createdAt: "2026-10-12T10:00:00.000Z"
};

describe("MyBookings page", () => {

    beforeEach(() => {
        vi.clearAllMocks();

        api.get.mockResolvedValue({
            data: {
                data: {
                    bookings: [sampleBooking]
                }
            }
        });
    });

    it("shows Cancel Booking for a client with a pending booking", async () => {

        useAuth.mockReturnValue({
            user: {
                id: "client123",
                role: "client",
                fullName: "Test Client"
            }
        });

        render(
            <MemoryRouter>
                <MyBookings />
            </MemoryRouter>
        );

        expect(
            await screen.findByText("Website Development")
        ).toBeInTheDocument();

        expect(
            screen.getByRole("button", { name: "Cancel Booking" })
        ).toBeInTheDocument();

        expect(
            screen.queryByRole("button", { name: "Confirm Booking" })
        ).not.toBeInTheDocument();
    });

    it("shows Confirm Booking for a freelancer with a pending booking", async () => {

        useAuth.mockReturnValue({
            user: {
                id: "freelancer123",
                role: "freelancer",
                fullName: "Test Freelancer"
            }
        });

        render(
            <MemoryRouter>
                <MyBookings />
            </MemoryRouter>
        );

        expect(
            await screen.findByText("Website Development")
        ).toBeInTheDocument();

        expect(
            screen.getByRole("button", { name: "Confirm Booking" })
        ).toBeInTheDocument();

        expect(
            screen.queryByRole("button", { name: "Cancel Booking" })
        ).not.toBeInTheDocument();
    });

it("allows a freelancer to confirm a pending booking", async () => {
    useAuth.mockReturnValue({
        user: {
            id: "freelancer123",
            role: "freelancer",
            fullName: "Test Freelancer"
        }
    });

    api.patch.mockResolvedValue({
        status: 200,
        data: {
            success: true,
            data: {
                booking: {
                    ...sampleBooking,
                    status: "confirmed"
                }
            }
        }
    });

    const user = userEvent.setup();

    render(
        <MemoryRouter>
            <MyBookings />
        </MemoryRouter>
    );

    const confirmButton = await screen.findByRole(
        "button",
        { name: "Confirm Booking" }
    );

    await user.click(confirmButton);

    // Verify the correct backend endpoint was called.
    expect(api.patch).toHaveBeenCalledWith(
        `/bookings/${sampleBooking._id}/status`,
        { status: "confirmed" }
    );

    // Verify the booking status changes on the page.
    expect(
        await screen.findByText("confirmed")
    ).toBeInTheDocument();

    // A confirmed booking should now show Complete Booking.
    expect(
        screen.getByRole("button", { name: "Complete Booking" })
    ).toBeInTheDocument();

    // Confirm Booking must disappear after confirmation.
    expect(
        screen.queryByRole("button", { name: "Confirm Booking" })
    ).not.toBeInTheDocument();
});

it("allows a client to cancel a pending booking", async () => {
    useAuth.mockReturnValue({
        user: {
            id: "client123",
            role: "client",
            fullName: "Test Client"
        }
    });

    api.patch.mockResolvedValue({
        status: 200,
        data: {
            success: true,
            data: {
                booking: {
                    ...sampleBooking,
                    status: "cancelled"
                }
            }
        }
    });

    const user = userEvent.setup();

    render(
        <MemoryRouter>
            <MyBookings />
        </MemoryRouter>
    );

    // Find and click the Cancel Booking button.
    const cancelButton = await screen.findByRole(
        "button",
        { name: "Cancel Booking" }
    );

    await user.click(cancelButton);

    // Verify that React sends the correct PATCH request.
    expect(api.patch).toHaveBeenCalledWith(
        `/bookings/${sampleBooking._id}/status`,
        { status: "cancelled" }
    );

    // Verify that the displayed status changes.
    expect(
        await screen.findByText("cancelled")
    ).toBeInTheDocument();

    // Cancelled bookings should no longer have a cancel button.
    expect(
        screen.queryByRole("button", { name: "Cancel Booking" })
    ).not.toBeInTheDocument();
});

it("allows a freelancer to complete a confirmed booking", async () => {
    useAuth.mockReturnValue({
        user: {
            id: "freelancer123",
            role: "freelancer",
            fullName: "Test Freelancer"
        }
    });

    // Return a confirmed booking from the history endpoint.
    api.get.mockResolvedValue({
        data: {
            data: {
                bookings: [
                    {
                        ...sampleBooking,
                        status: "confirmed"
                    }
                ]
            }
        }
    });

    // Simulate the backend completing the booking.
    api.patch.mockResolvedValue({
        status: 200,
        data: {
            success: true,
            data: {
                booking: {
                    ...sampleBooking,
                    status: "completed"
                }
            }
        }
    });

    const user = userEvent.setup();

    render(
        <MemoryRouter>
            <MyBookings />
        </MemoryRouter>
    );

    // Freelancer should see Complete Booking.
    const completeButton = await screen.findByRole(
        "button",
        { name: "Complete Booking" }
    );

    // Confirm Booking should not appear anymore.
    expect(
        screen.queryByRole("button", { name: "Confirm Booking" })
    ).not.toBeInTheDocument();

    await user.click(completeButton);

    // Verify the correct backend request.
    expect(api.patch).toHaveBeenCalledWith(
        `/bookings/${sampleBooking._id}/status`,
        { status: "completed" }
    );

    // Verify that the status updates.
    expect(
        await screen.findByText("completed")
    ).toBeInTheDocument();

    // Completed bookings should have no further action.
    expect(
        screen.queryByRole("button", { name: "Complete Booking" })
    ).not.toBeInTheDocument();
});

it("shows an error and preserves the booking status when an update fails", async () => {
    useAuth.mockReturnValue({
        user: {
            id: "freelancer123",
            role: "freelancer",
            fullName: "Test Freelancer"
        }
    });

    // Simulate the backend rejecting the status change.
    api.patch.mockRejectedValue({
        response: {
            status: 409,
            data: {
                message: "Invalid booking status transition."
            }
        }
    });

    const user = userEvent.setup();

    render(
        <MemoryRouter>
            <MyBookings />
        </MemoryRouter>
    );

    // The booking initially has a pending status.
    expect(
        await screen.findByText("pending")
    ).toBeInTheDocument();

    // Attempt to confirm the booking.
    await user.click(
        screen.getByRole("button", {
            name: "Confirm Booking"
        })
    );

    // The frontend should show an error.
    expect(
        await screen.findByText(
            "This booking can no longer be updated. Please refresh the page."
        )
    ).toBeInTheDocument();

    // The booking status must remain unchanged.
    expect(
        screen.getByText("pending")
    ).toBeInTheDocument();

    // The Complete Booking button should NOT appear.
    expect(
        screen.queryByRole("button", {
            name: "Complete Booking"
        })
    ).not.toBeInTheDocument();
});

});
