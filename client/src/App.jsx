import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Gigs from "./pages/Gigs";
import GigDetail from "./pages/GigDetail";
import MyGigs from "./pages/MyGigs";
import GigForm from "./pages/GigForm";
import MyBookings from "./pages/MyBookings";
import MyTransactions from "./pages/MyTransactions";
import FreelancerIncome from "./pages/FreelancerIncome";

const App = () => (
    <>
        <Navbar />
        <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/gigs" element={<Gigs />} />
            <Route path="/gigs/:id" element={<GigDetail />} />

<Route
    path="/bookings"
    element={
        <ProtectedRoute allowedRoles={["client", "freelancer"]}>
            <MyBookings />
        </ProtectedRoute>
    }
/>

<Route
    path="/transactions"
    element={
        <ProtectedRoute allowedRoles={["client", "freelancer"]}>
            <MyTransactions />
        </ProtectedRoute>
    }
/>

<Route
    path="/income"
    element={
        <ProtectedRoute allowedRoles={["freelancer"]}>
            <FreelancerIncome />
        </ProtectedRoute>
    }
/>



            <Route path="/my-gigs" element={
                <ProtectedRoute allowedRoles={["freelancer"]}>
                    <MyGigs />
                </ProtectedRoute>
            } />
            <Route path="/gigs/new" element={
                <ProtectedRoute allowedRoles={["freelancer"]}>
                    <GigForm />
                </ProtectedRoute>
            } />
            <Route path="/gigs/:id/edit" element={
                <ProtectedRoute allowedRoles={["freelancer"]}>
                    <GigForm />
                </ProtectedRoute>
            } />

            <Route path="*" element={<div className="container">Page not found.</div>} />
        </Routes>
    </>
);

export default App;