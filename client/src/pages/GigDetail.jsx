import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../api/axios";
import ErrorMessage from "../components/ErrorMessage";

const GigDetail = () => {
    const { id } = useParams();
    const [gig, setGig] = useState(null);
    const [error, setError] = useState(null);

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
                <p><strong>Freelancer:</strong> {gig.freelancer.fullName}</p>
            )}
            <Link to="/gigs" className="btn secondary">Back to gigs</Link>
        </div>
    );
};

export default GigDetail;