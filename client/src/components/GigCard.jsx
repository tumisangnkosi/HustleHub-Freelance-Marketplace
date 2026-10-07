import { Link } from "react-router-dom";

const GigCard = ({ gig }) => {
    return (
        <article className="gig-card">
            <h3>{gig.title}</h3>
            <p className="gig-category">{gig.category}</p>
            <p className="gig-description">
                {gig.description.length > 120
                    ? `${gig.description.slice(0, 120)}…`
                    : gig.description}
            </p>
            <div className="gig-meta">
                <span>R{gig.price}</span>
                <span>{gig.deliveryDays} day(s)</span>
            </div>
            {gig.freelancer && (
                <p className="gig-owner">by {gig.freelancer.fullName}</p>
            )}
            <Link to={`/gigs/${gig._id}`} className="btn">View</Link>
        </article>
    );
};

export default GigCard;