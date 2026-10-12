
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import api from "../api/axios";
import ErrorMessage from "../components/ErrorMessage";

const MyTransactions = () => {
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const loadTransactions = async () => {
            try {
                const response = await api.get("/transactions/my");

                setTransactions(
                    response.data.data.transactions
                );

            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    "Unable to load your transactions."
                );

            } finally {
                setLoading(false);
            }
        };

        loadTransactions();
    }, []);

    if (loading) {
        return (
            <div className="container">
                <p>Loading your transactions...</p>
            </div>
        );
    }

    return (
        <div className="container">
            <h1>My Transactions</h1>

            <p>
                View your simulated transaction history.
                No real payments are processed.
            </p>

            {error && <ErrorMessage message={error} />}

            {!error && transactions.length === 0 && (
                <p>You have no transactions yet.</p>
            )}

            {!error && transactions.length > 0 && (
                <div className="booking-list">
                    {transactions.map((transaction) => (
                        <div
                            key={transaction._id}
                            className="booking-card"
                        >
                            <h3>
                                {transaction.booking?.gig?.title ||
                                    "Gig unavailable"}
                            </h3>

                            <p>
                                <strong>Amount:</strong>{" "}
                                R{transaction.amount}
                            </p>

                            <p>
                                <strong>Transaction Status:</strong>{" "}
                                <span className="booking-status">
                                    {transaction.status}
                                </span>
                            </p>

                            <p>
                                <strong>Payment Method:</strong>{" "}
                                {transaction.paymentMethod}
                            </p>

                            <p>
                                <strong>Date:</strong>{" "}
                                {new Date(
                                    transaction.createdAt
                                ).toLocaleDateString()}
                            </p>
                        </div>
                    ))}
                </div>
            )}

            <div style={{ marginTop: "1.5rem" }}>
                <Link to="/bookings" className="btn secondary">
                    Back to Bookings
                </Link>
            </div>
        </div>
    );
};

export default MyTransactions;
