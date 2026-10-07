import { createContext, useContext, useEffect, useState } from "react";
import api from "../api/axios";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(null);
    const [initialising, setInitialising] = useState(true);

    // Restore session from localStorage on load
    useEffect(() => {
        const storedToken = localStorage.getItem("hh_token");
        const storedUser = localStorage.getItem("hh_user");

        if (storedToken && storedUser) {
            try {
                setToken(storedToken);
                setUser(JSON.parse(storedUser));
            } catch {
                localStorage.removeItem("hh_token");
                localStorage.removeItem("hh_user");
            }
        }
        setInitialising(false);
    }, []);

    const login = async (email, password) => {
        const res = await api.post("/auth/login", { email, password });
        const { user, token } = res.data.data;
        setUser(user);
        setToken(token);
        localStorage.setItem("hh_token", token);
        localStorage.setItem("hh_user", JSON.stringify(user));
        return user;
    };

    const register = async (payload) => {
        const res = await api.post("/auth/register", payload);
        const { user, token } = res.data.data;
        setUser(user);
        setToken(token);
        localStorage.setItem("hh_token", token);
        localStorage.setItem("hh_user", JSON.stringify(user));
        return user;
    };

    const logout = () => {
        setUser(null);
        setToken(null);
        localStorage.removeItem("hh_token");
        localStorage.removeItem("hh_user");
    };

    return (
        <AuthContext.Provider
            value={{ user, token, login, register, logout, initialising }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
    return ctx;
};