import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ErrorMessage from "../components/ErrorMessage";

const Register = () => {
    const { register } = useAuth();
    const navigate = useNavigate();
    const [form, setForm] = useState({
        fullName: "",
        email: "",
        password: "",
        role: "freelancer"
    });
    const [error, setError] = useState(null);

    const handleChange = (e) =>
        setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        try {
            await register(form);
            navigate("/gigs");
        } catch (err) {
            setError(err.response?.data || { message: "Registration failed." });
        }
    };

    return (
        <div className="container">
            <h1>Register</h1>
            <ErrorMessage message={error?.message} errors={error?.errors} />
            <form onSubmit={handleSubmit} className="form">
                <label>
                    Full name
                    <input
                        type="text"
                        name="fullName"
                        value={form.fullName}
                        onChange={handleChange}
                        required
                        minLength={2}
                        maxLength={100}
                    />
                </label>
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
                        minLength={8}
                    />
                </label>
                <label>
                    Role
                    <select name="role" value={form.role} onChange={handleChange}>
                        <option value="freelancer">Freelancer</option>
                        <option value="client">Client</option>
                    </select>
                </label>
                <button type="submit" className="btn">Create account</button>
            </form>
            <p>Already have one? <Link to="/login">Login</Link></p>
        </div>
    );
};

export default Register;