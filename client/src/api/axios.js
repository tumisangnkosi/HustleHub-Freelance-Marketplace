import axios from "axios";

// Central axios instance — every request goes through here.
// Using a single instance means the auth header is always injected,
// and error shapes are consistent.
const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "https://localhost:5000/api",
    headers: {
        "Content-Type": "application/json"
    }
});

// Attach JWT automatically
api.interceptors.request.use((config) => {
    const token = localStorage.getItem("hh_token");
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Normalise errors — pages can rely on error.response.data.message
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            // Token expired — clear stale session
            localStorage.removeItem("hh_token");
            localStorage.removeItem("hh_user");
        }
        return Promise.reject(error);
    }
);

export default api;