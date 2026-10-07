import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const Home = () => {
    const { user } = useAuth();
    return (
        <div className="container hero">
            <h1>Welcome to HustleHub+</h1>
            <p>The secure marketplace for freelancers and clients.</p>
            <div className="hero-actions">
                <Link className="btn" to="/gigs">Browse Gigs</Link>
                {!user && <Link className="btn secondary" to="/register">Get Started</Link>}
            </div>
        </div>
    );
};

export default Home;