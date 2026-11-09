import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import api from "../api/axios";
import ErrorMessage from "../components/ErrorMessage";

const formatCurrency = (value) =>
    new Intl.NumberFormat("en-ZA", {
        style: "currency",
        currency: "ZAR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(Number(value || 0));

const formatMonth = (month) => {
    const [year, monthNumber] = month.split("-").map(Number);
    return new Date(year, monthNumber - 1, 1).toLocaleDateString("en-ZA", {
        month: "short",
        year: "2-digit"
    });
};

const IncomeChart = ({ monthlyIncome }) => {
    if (!monthlyIncome?.length) {
        return <p>No monthly income data is available yet.</p>;
    }

    const chartHeight = 220;
    const topPadding = 16;
    const bottomPadding = 42;
    const chartWidth = Math.max(720, monthlyIncome.length * 62);
    const groupWidth = chartWidth / monthlyIncome.length;
    const maxIncome = Math.max(
        1,
        ...monthlyIncome.map((item) => Math.max(item.gross || 0, item.net || 0))
    );
    const usableHeight = chartHeight - topPadding - bottomPadding;
    const barWidth = Math.min(18, groupWidth * 0.28);

    return (
        <div className="income-chart-scroll">
            <svg
                className="income-chart"
                viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                role="img"
                aria-label="Monthly gross income and net income bar chart"
            >
                <title>Monthly gross income compared with net income</title>
                {monthlyIncome.map((item, index) => {
                    const center = index * groupWidth + groupWidth / 2;
                    const grossHeight = (Number(item.gross || 0) / maxIncome) * usableHeight;
                    const netHeight = (Number(item.net || 0) / maxIncome) * usableHeight;
                    const baseline = chartHeight - bottomPadding;

                    return (
                        <g key={item.month}>
                            <rect
                                x={center - barWidth - 2}
                                y={baseline - grossHeight}
                                width={barWidth}
                                height={grossHeight}
                                rx="3"
                                className="income-chart-gross"
                            >
                                <title>{`${formatMonth(item.month)} gross: ${formatCurrency(item.gross)}`}</title>
                            </rect>
                            <rect
                                x={center + 2}
                                y={baseline - netHeight}
                                width={barWidth}
                                height={netHeight}
                                rx="3"
                                className="income-chart-net"
                            >
                                <title>{`${formatMonth(item.month)} net: ${formatCurrency(item.net)}`}</title>
                            </rect>
                            <text
                                x={center}
                                y={baseline + 20}
                                textAnchor="middle"
                                className="income-chart-label"
                            >
                                {formatMonth(item.month)}
                            </text>
                        </g>
                    );
                })}
                <line
                    x1="0"
                    y1={chartHeight - bottomPadding}
                    x2={chartWidth}
                    y2={chartHeight - bottomPadding}
                    className="income-chart-axis"
                />
            </svg>
        </div>
    );
};

const FreelancerIncome = () => {
    const [summary, setSummary] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const loadIncome = async () => {
            try {
                const response = await api.get("/finance/summary");
                setSummary(response.data.data.summary);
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
        <div className="container freelancer-income-page">
            <h1>Freelancer Income Dashboard</h1>
            <p>
                View your simulated income, estimated tax and net income for tax year {summary?.taxYear?.label || ""}.
                No real payments are processed.
            </p>

            {error && <ErrorMessage message={error} />}

            {!error && summary && (
                <>
                    <div className="income-grid">
                        <div className="income-card">
                            <h3>Gross Income</h3>
                            <p className="income-value">{formatCurrency(summary.grossIncome)}</p>
                            <span className="income-card-note">Completed, non-refunded transactions</span>
                        </div>
                        <div className="income-card">
                            <h3>Estimated Tax</h3>
                            <p className="income-value">{formatCurrency(summary.estimatedTax)}</p>
                            <span className="income-card-note">Estimated for planning purposes</span>
                        </div>
                        <div className="income-card">
                            <h3>Net Income</h3>
                            <p className="income-value">{formatCurrency(summary.netIncome)}</p>
                            <span className="income-card-note">Gross income minus estimated tax</span>
                        </div>
                        <div className="income-card">
                            <h3>Completed Transactions</h3>
                            <p className="income-value">{summary.completedTransactions}</p>
                        </div>
                        <div className="income-card">
                            <h3>Refunded Transactions</h3>
                            <p className="income-value">{summary.refundedTransactions}</p>
                            <span className="income-card-note">Refunded total: {formatCurrency(summary.refundedAmount)}</span>
                        </div>
                    </div>

                    <section className="income-chart-card" aria-labelledby="monthly-income-heading">
                        <h2 id="monthly-income-heading">Monthly Income Breakdown</h2>
                        <div className="income-chart-legend">
                            <span><i className="income-legend-gross" /> Gross income</span>
                            <span><i className="income-legend-net" /> Net income</span>
                        </div>
                        <IncomeChart monthlyIncome={summary.monthlyIncome} />
                    </section>

                    <section className="income-tax-info">
                        <h2>Tax estimate information</h2>
                        <p>
                            Tax year: {summary.taxYear.label} ({summary.taxYear.startsOn} to {summary.taxYear.endsOn})
                        </p>
                        <p>
                            Effective tax rate: {Number(summary.effectiveTaxRate || 0).toFixed(2)}% ·
                            Marginal tax rate: {Number(summary.marginalTaxRate || 0).toFixed(2)}%
                        </p>
                        <p className="income-disclaimer">
                            This is an estimate based on the assumptions shown below, not an official SARS assessment.
                            It may not account for deductions, credits, or your full personal tax circumstances.
                        </p>
                        {Array.isArray(summary.assumptions) && (
                            <ul>
                                {summary.assumptions.map((assumption, index) => (
                                    <li key={index}>{assumption}</li>
                                ))}
                            </ul>
                        )}
                    </section>
                </>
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
