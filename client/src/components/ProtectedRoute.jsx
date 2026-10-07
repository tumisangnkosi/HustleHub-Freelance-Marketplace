import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ProtectedRoute = ({ children, allowedRoles }) => {
    const { user, initialising } = useAuth();
    const location = useLocation();

    if (initialising) return <div className="container">Loading…</div>;

    if (!user) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    if (allowedRoles && !allowedRoles.includes(user.role)) {
        return (
            <div className="container error">
                You do not have permission to access this page.
            </div>
        );
    }

    return children;
};

export default ProtectedRoute;