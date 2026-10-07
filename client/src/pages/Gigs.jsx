import { useEffect, useState } from "react";
import api from "../api/axios";
import GigCard from "../components/GigCard";
import ErrorMessage from "../components/ErrorMessage";

const CATEGORIES = [
    "", "Web Development", "Mobile Development", "Graphic Design",
    "Writing", "Digital Marketing", "Data & Analytics", "Other"
];

const Gigs = () => {
    const [gigs, setGigs] = useState([]);
    const [filters, setFilters] = useState({
        category: "",
        search: "",
        minPrice: "",
        maxPrice: ""
    });
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);

    const load = async () => {
        setLoading(true);
        setError(null);
        try {
            const params = {};
            if (filters.category) params.category = filters.category;
            if (filters.search) params.search = filters.search;
            if (filters.minPrice) params.minPrice = filters.minPrice;
            if (filters.maxPrice) params.maxPrice = filters.maxPrice;

            const res = await api.get("/gigs", { params });
            setGigs(res.data.data.gigs);
        } catch (err) {
            setError(err.response?.data || { message: "Could not load gigs." });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <div className="container">
            <h1>Browse Gigs</h1>

            <form
                className="filters"
                onSubmit={(e) => {
                    e.preventDefault();
                    load();
                }}
            >
                <input
                    placeholder="Search…"
                    value={filters.search}
                    onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                />
                <select
                    value={filters.category}
                    onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                >
                    {CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c || "All categories"}</option>
                    ))}
                </select>
                <input
                    type="number"
                    placeholder="Min price"
                    value={filters.minPrice}
                    onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
                />
                <input
                    type="number"
                    placeholder="Max price"
                    value={filters.maxPrice}
                    onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
                />
                <button className="btn" type="submit">Filter</button>
            </form>

            <ErrorMessage message={error?.message} errors={error?.errors} />

            {loading ? (
                <p>Loading…</p>
            ) : gigs.length === 0 ? (
                <p>No gigs found.</p>
            ) : (
                <div className="gig-grid">
                    {gigs.map((g) => (
                        <GigCard key={g._id} gig={g} />
                    ))}
                </div>
            )}
        </div>
    );
};

export default Gigs;