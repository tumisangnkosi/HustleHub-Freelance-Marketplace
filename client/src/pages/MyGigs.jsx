import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import ErrorMessage from "../components/ErrorMessage";

const MyGigs = () => {
    const [gigs, setGigs] = useState([]);
    const [error, setError] = useState(null);

    const load = async () => {
        try {
            const res = await api.get("/gigs", { params: { mine: "true" } });
            setGigs(res.data.data.gigs);
        } catch (err) {
            setError(err.response?.data || { message: "Could not load your gigs." });
        }
    };

    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleDelete = async (id) => {
        if (!window.confirm("Delete this gig? This cannot be undone.")) return;
        try {
            await api.delete(`/gigs/${id}`);
            setGigs((prev) => prev.filter((g) => g._id !== id));
        } catch (err) {
            setError(err.response?.data || { message: "Delete failed." });
        }
    };

    return (
        <div className="container">
            <h1>My Gigs</h1>
            <Link className="btn" to="/gigs/new">Create new gig</Link>
            <ErrorMessage message={error?.message} />

            {gigs.length === 0 ? (
                <p>You haven't created any gigs yet.</p>
            ) : (
                <table className="table">
                    <thead>
                        <tr>
                            <th>Title</th>
                            <th>Category</th>
                            <th>Price</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {gigs.map((g) => (
                            <tr key={g._id}>
                                <td>{g.title}</td>
                                <td>{g.category}</td>
                                <td>R{g.price}</td>
                                <td>
                                    <Link to={`/gigs/${g._id}/edit`}>Edit</Link>
                                    {" | "}
                                    <button
                                        className="link-btn"
                                        onClick={() => handleDelete(g._id)}
                                    >
                                        Delete
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
};

export default MyGigs;