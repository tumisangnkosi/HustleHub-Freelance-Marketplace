import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Navbar from "../components/Navbar";
import { AuthProvider } from "../context/AuthContext";

const renderNav = () =>
    render(
        <MemoryRouter>
            <AuthProvider>
                <Navbar />
            </AuthProvider>
        </MemoryRouter>
    );

describe("Navbar", () => {
    it("shows guest links when logged out", () => {
        renderNav();
        expect(screen.getByText(/login/i)).toBeInTheDocument();
        expect(screen.getByText(/register/i)).toBeInTheDocument();
        expect(screen.queryByText(/my gigs/i)).not.toBeInTheDocument();
    });
});