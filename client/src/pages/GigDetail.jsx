import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../api/axios";
import ErrorMessage from "../components/ErrorMessage";
import { useAuth } from "../context/AuthContext";

const GigDetail = () => {
    const { id } = useParams();
    const [gig, setGig] = useState(null);
    const [error, setError] = useState(null);
    const { user } = useAuth();

    const [bookingLoading, setBookingLoading] = useState(false);
    const [bookingSuccess, setBookingSuccess] = useState(false);
    const [bookingError, setBookingError] = useState(null);

    useEffect(() => {
        const load = async () => {
            try {
                const res = await api.get(`/gigs/${id}`);
                setGig(res.data.data.gig);
            } catch (err) {
                setError(err.response?.data || { message: "Gig not found." });
            }
        };
        load();
    }, [id]);

const handleBooking = async () => {
    // Only authenticated clients can submit bookings.
    if (!user || user.role !== "client" || !gig) {
        return;
    }

    // Prevent repeated clicks while processing.
    if (bookingLoading || bookingSuccess) {
        return;
    }

    setBookingLoading(true);
    setBookingError(null);

    try {
        // Send the gig ID to the backend.
        // Axios automatically attaches the JWT.
        const response = await api.post("/bookings", {
            gigId: gig._id
        });

        // Confirm the API created the booking.
        if (response.status === 201 && response.data.success) {
            setBookingSuccess(true);
        }

    } catch (err) {
        // Display a safe, user-friendly error.
        const status = err.response?.status;

        if (status === 401) {
            setBookingError("Your session has expired. Please log in again.");
        } else if (status === 429) {
            setBookingError("Too many booking requests. Please try again later.");
        } else {
            setBookingError(
                err.response?.data?.message ||
                "Unable to create booking. Please try again."
            );
        }

    } finally {
        setBookingLoading(false);
    }
};


    if (error) {
        return (
            <div className="container">
                <ErrorMessage message={error.message} />
            </div>
        );
    }
    if (!gig) return <div className="container">Loading…</div>;

    return (
        <div className="container">
            <h1>{gig.title}</h1>
            <p className="gig-category">{gig.category}</p>
            <p>{gig.description}</p>
            <p><strong>Price:</strong> R{gig.price}</p>
            <p><strong>Delivery:</strong> {gig.deliveryDays} day(s)</p>

{gig.freelancer && (
    <p>
        <strong>Freelancer:</strong> {gig.freelancer.fullName}
    </p>
)}

{/* Booking error message */}
{bookingError && (
    <ErrorMessage message={bookingError} />
)}

{/* Booking successful */}
{bookingSuccess && (
    <div role="status" className="booking-success">
        <p>Booking created successfully!</p>
        <p>Your booking is currently pending confirmation.</p>
        <Link to="/bookings" className="btn">
            View My Bookings
        </Link>
    </div>
)}

{/* Booking button for authenticated clients */}
{user?.role === "client" && !bookingSuccess && (
    <button
        type="button"
        className="btn"
        onClick={handleBooking}
        disabled={bookingLoading}
    >
        {bookingLoading ? "Booking..." : "Book Gig"}
    </button>
)}

{/* Login link for visitors */}
{!user && (
    <p>
        Want to book this gig?{" "}
        <Link to="/login">Log in as a client</Link>
    </p>
)}

<Link to="/gigs" className="btn secondary">
    Back to gigs
</Link>

        </div>
    );
};

export default GigDetail;