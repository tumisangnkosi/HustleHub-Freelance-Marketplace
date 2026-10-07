import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const Navbar = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate("/");
    };

    return (
        <nav className="navbar">
            <Link to="/" className="nav-brand">HustleHub+</Link>
            <div className="nav-links">
                <Link to="/gigs">Browse Gigs</Link>
                {user && user.role === "freelancer" && (
                    <>
                        <Link to="/my-gigs">My Gigs</Link>
                        <Link to="/gigs/new">Create Gig</Link>
                    </>
                )}
                {!user && (
                    <>
                        <Link to="/login">Login</Link>
                        <Link to="/register">Register</Link>
                    </>
                )}
                {user && (
                    <>
                        <span className="nav-user">
                            {user.fullName} ({user.role})
                        </span>
                        <button onClick={handleLogout}>Logout</button>
                    </>
                )}
            </div>
        </nav>
    );
};

export default Navbar;