
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import api from "../api/axios";
import ErrorMessage from "../components/ErrorMessage";

const FreelancerIncome = () => {
    const [income, setIncome] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const loadIncome = async () => {
            try {
                const response = await api.get(
                    "/transactions/income"
                );

                setIncome(response.data.data.income);

            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    "Unable to load your income summary."
                );

            } finally {
                setLoading(false);
            }
        };

        loadIncome();
    }, []);

    if (loading) {
        return (
            <div className="container">
                <p>Loading income summary...</p>
            </div>
        );
    }

    return (
        <div className="container">
            <h1>Freelancer Income</h1>

            <p>
                Track your simulated transaction revenue and
                refunds. No real payments are processed.
            </p>

            {error && <ErrorMessage message={error} />}

            {!error && income && (
                <div className="income-grid">

                    <div className="income-card">
                        <h3>Non-refunded Simulated Revenue</h3>
                        <p className="income-value">
                            R{income.totalIncome.toLocaleString("en-ZA")}
                        </p>
                    </div>

                    <div className="income-card">
                        <h3>Completed Simulated Transactions</h3>
                        <p className="income-value">
                            {income.completedTransactions}
                        </p>
                    </div>

                    <div className="income-card">
                        <h3>Refunded Transactions</h3>
                        <p className="income-value">
                            {income.refundedTransactions}
                        </p>
                    </div>

                    <div className="income-card">
                        <h3>Refunded Amount</h3>
                        <p className="income-value">
                            R{income.refundedAmount.toLocaleString("en-ZA")}
                        </p>
                    </div>

                </div>
            )}

            <div style={{ marginTop: "1.5rem" }}>
                <Link to="/transactions" className="btn secondary">
                    View My Transactions
                </Link>
            </div>
        </div>
    );
};

export default FreelancerIncome;
