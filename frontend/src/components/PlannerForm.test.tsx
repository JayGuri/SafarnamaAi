import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Place } from "@/lib/api";
import { emptyForm } from "@/lib/validate";
import { PlannerForm } from "./PlannerForm";

const draft = {
  ...emptyForm(),
  origin: "Mumbai",
  destination: "Goa",
  start_date: "2027-01-20",
  end_date: "2027-01-22",
  travelers: "6",
  group_type: "friends" as const,
  budget_tier: "comfort" as const,
  budget: "90000",
  interests: ["Beaches"],
};

describe("PlannerForm", () => {
  it("works before /api/meta answers and sends the requirements with the plan", async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    // No meta: a sleeping API host must not block the form.
    render(<PlannerForm submitting={false} onSubmit={onSubmit} initial={draft} today="2027-01-01" />);

    for (let i = 0; i < 4; i++) await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.getByRole("heading", { name: /your requirements/i })).toBeInTheDocument();

    await user.type(screen.getByRole("textbox", { name: /describe your group/i }), "Beach trip for 6 guys");
    await user.click(screen.getByRole("button", { name: /veg \+ non-veg/i }));
    await user.click(screen.getByRole("button", { name: /veg \+ non-veg/i })); // pressed chips don't add twice
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await user.click(screen.getByRole("button", { name: "Create my plan" }));

    const [req, form] = onSubmit.mock.calls[0];
    expect(req.notes).toBe("Beach trip for 6 guys. Mixed veg and non-veg group: every food stop must have good options for both.");
    expect(form.destination).toBe("Goa");
  });

  it("prices each style per person and warns about a short budget before planning", async () => {
    const user = userEvent.setup();
    const place = (name: string, lat: number, lng: number) => ({ name, lat, lng, country: "India", country_code: "IN" }) as Place;
    render(<PlannerForm submitting={false} onSubmit={vi.fn()} initial={{ ...draft, budget: "6000" }} today="2027-01-01" from={place("Mumbai", 19.08, 72.88)} to={place("Goa", 15.3, 74.1)} />);
    for (let i = 0; i < 2; i++) await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(screen.getAllByText(/per person, usually/i)).toHaveLength(3);
    expect(screen.getByText(/short per person/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /^Use ₹/ }));
    expect(screen.queryByText(/short per person/i)).not.toBeInTheDocument();
  });
});
