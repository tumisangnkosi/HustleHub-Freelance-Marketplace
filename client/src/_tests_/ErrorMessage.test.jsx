import { render, screen } from "@testing-library/react";
import ErrorMessage from "../components/ErrorMessage";

describe("ErrorMessage", () => {
    it("renders nothing when empty", () => {
        const { container } = render(<ErrorMessage />);
        expect(container.firstChild).toBeNull();
    });

    it("renders a message", () => {
        render(<ErrorMessage message="Something broke" />);
        expect(screen.getByRole("alert")).toHaveTextContent("Something broke");
    });

    it("renders field errors", () => {
        render(
            <ErrorMessage errors={[{ field: "title", message: "required" }]} />
        );
        expect(screen.getByText(/title/)).toBeInTheDocument();
        expect(screen.getByText(/required/)).toBeInTheDocument();
    });
});