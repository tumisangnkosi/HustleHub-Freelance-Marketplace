import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ErrorMessage from "../components/ErrorMessage";

const Login = () => {
    const { login } = useAuth();
    const navigate = useNavigate();
    const [form, setForm] = useState({ email: "", password: "" });
    const [error, setError] = useState(null);

    const handleChange = (e) =>
        setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        try {
            await login(form.email, form.password);
            navigate("/gigs");
        } catch (err) {
            setError(err.response?.data || { message: "Login failed." });
        }
    };

    return (
        <div className="container">
            <h1>Login</h1>
            <ErrorMessage message={error?.message} errors={error?.errors} />
            <form onSubmit={handleSubmit} className="form">
                <label>
                    Email
                    <input
                        type="email"
                        name="email"
                        value={form.email}
                        onChange={handleChange}
                        required
                    />
                </label>
                <label>
                    Password
                    <input
                        type="password"
                        name="password"
                        value={form.password}
                        onChange={handleChange}
                        required
                    />
                </label>
                <button type="submit" className="btn">Login</button>
            </form>
            <p>No account? <Link to="/register">Register</Link></p>
        </div>
    );
};

export default Login;