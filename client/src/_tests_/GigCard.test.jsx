import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import GigCard from "../components/GigCard";

const gig = {
    _id: "abc123",
    title: "Build a landing page",
    description:
        "A long description that should be truncated if it exceeds the limit set by the component.",
    category: "Web Development",
    price: 1500,
    deliveryDays: 5,
    freelancer: { fullName: "Jane Freelancer" }
};

describe("GigCard", () => {
    it("renders title, category, price and owner", () => {
        render(
            <MemoryRouter>
                <GigCard gig={gig} />
            </MemoryRouter>
        );

        expect(screen.getByText("Build a landing page")).toBeInTheDocument();
        expect(screen.getByText("Web Development")).toBeInTheDocument();
        expect(screen.getByText("R1500")).toBeInTheDocument();
        expect(screen.getByText(/Jane Freelancer/)).toBeInTheDocument();
    });

    it("has a working view link", () => {
        render(
            <MemoryRouter>
                <GigCard gig={gig} />
            </MemoryRouter>
        );
        expect(screen.getByRole("link", { name: /view/i })).toHaveAttribute(
            "href",
            "/gigs/abc123"
        );
    });
});