
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import ErrorMessage from "../components/ErrorMessage";

const MyBookings = () => {
    const { user } = useAuth();

    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [updatingId, setUpdatingId] = useState(null);
    const [actionError, setActionError] = useState(null);

    // Load the logged-in user's bookings.
    useEffect(() => {
        const loadBookings = async () => {
            try {
                const response = await api.get("/bookings/my");

                setBookings(response.data.data.bookings);

            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    "Unable to load your bookings."
                );

            } finally {
                setLoading(false);
            }
        };

        loadBookings();
    }, []);

const handleStatusUpdate = async (bookingId, newStatus) => {
    // Prevent another request while an update is processing.
    if (updatingId !== null) {
        return;
    }

    setUpdatingId(bookingId);
    setActionError(null);

    try {
        // Call the secure booking status endpoint.
        const response = await api.patch(
            `/bookings/${bookingId}/status`,
            { status: newStatus }
        );

        // Only update the page after a successful response.
        if (response.status === 200 && response.data.success) {
            const updatedBooking = response.data.data.booking;

            setBookings((previousBookings) =>
                previousBookings.map((booking) =>
                    booking._id === bookingId
                        ? {
                            ...booking,
                            status: updatedBooking.status
                        }
                        : booking
                )
            );
        }

    } catch (err) {
        const status = err.response?.status;

        if (status === 401) {
            setActionError(
                "Your session has expired. Please log in again."
            );
        } else if (status === 409) {
            setActionError(
                "This booking can no longer be updated. Please refresh the page."
            );
        } else if (status === 429) {
            setActionError(
                "Too many requests. Please try again later."
            );
        } else {
            setActionError(
                err.response?.data?.message ||
                "Unable to update booking status."
            );
        }

    } finally {
        setUpdatingId(null);
    }
};


    if (loading) {
        return (
            <div className="container">
                <p>Loading your bookings...</p>
            </div>
        );
    }

    return (
        <div className="container">

            <h1>
                {user?.role === "freelancer"
                    ? "Received Bookings"
                    : "My Bookings"}
            </h1>

            <p>
                {user?.role === "freelancer"
                    ? "View bookings received for your gigs."
                    : "View your booking history and statuses."}
            </p>

            {error && <ErrorMessage message={error} />}
            {actionError && (
    <div role="alert">
        <ErrorMessage message={actionError} />
    </div>
)}

            {!error && bookings.length === 0 && (
                <div>
                    <p>You have no bookings yet.</p>
                    <Link to="/gigs" className="btn">
                        Browse Gigs
                    </Link>
                </div>
            )}

            {!error && bookings.length > 0 && (
                <div className="booking-list">

                    {bookings.map((booking) => (
                        <div
                            className="booking-card"
                            key={booking._id}
                        >
                            <h3>
                                {booking.gig?.title ||
                                    "Gig unavailable"}
                            </h3>

                            <p>
                                <strong>Amount:</strong>{" "}
                                R{booking.amount}
                            </p>

                            <p>
                                <strong>Status:</strong>{" "}
                                <span className="booking-status">
                                    {booking.status}
                                </span>
                            </p>

                            <p>
                                <strong>Booked:</strong>{" "}
                                {new Date(
                                    booking.createdAt
                                ).toLocaleDateString()}
                            </p>

                            {user?.role === "freelancer" && (
                                <p>
                                    <strong>Client:</strong>{" "}
                                    {booking.client?.fullName ||
                                        "Unknown client"}
                                </p>
                            )}

                            {user?.role === "client" && (
                                <p>
                                    <strong>Freelancer:</strong>{" "}
                                    {booking.freelancer?.fullName ||
                                        "Unknown freelancer"}
                                </p>
                            )}

{/* Client can cancel a pending booking */}
{user?.role === "client" &&
    booking.status === "pending" && (
        <button
            type="button"
            className="btn secondary"
            disabled={updatingId !== null}
            onClick={() =>
                handleStatusUpdate(booking._id, "cancelled")
            }
        >
            {updatingId === booking._id
                ? "Cancelling..."
                : "Cancel Booking"}
        </button>
    )}

{/* Freelancer can confirm a pending booking */}
{user?.role === "freelancer" &&
    booking.status === "pending" && (
        <button
            type="button"
            className="btn"
            disabled={updatingId !== null}
            onClick={() =>
                handleStatusUpdate(booking._id, "confirmed")
            }
        >
            {updatingId === booking._id
                ? "Confirming..."
                : "Confirm Booking"}
        </button>
    )}

{/* Freelancer can complete a confirmed booking */}
{user?.role === "freelancer" &&
    booking.status === "confirmed" && (
        <button
            type="button"
            className="btn"
            disabled={updatingId !== null}
            onClick={() =>
                handleStatusUpdate(booking._id, "completed")
            }
        >
            {updatingId === booking._id
                ? "Completing..."
                : "Complete Booking"}
        </button>
    )}

                        </div>
                    ))}

                </div>
            )}

        </div>
    );
};

export default MyBookings;
