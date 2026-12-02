import { describe, it, expect } from "vitest";
import { buildLead } from "../api/lead.js";

describe("api/lead buildLead", () => {
  it("maps website fields to CRM Lead fields and drops empties", () => {
    const lead = buildLead({
      first_name: " Ada ",
      email: "ada@example.com",
      company_name: "Acme",
      company_size: "11-50",
      timeline: "1-3 months",
      last_name: "",
      access_key: "ignored",
    });
    expect(lead).toEqual({
      first_name: "Ada",
      email: "ada@example.com",
      organization: "Acme",
      no_of_employees: "11-50",
      custom_timeline: "1-3 months",
    });
  });

  it("rejects missing name, bad email and unknown company size", () => {
    expect(() => buildLead({ email: "a@b.co" })).toThrow();
    expect(() => buildLead({ first_name: "A", email: "nope" })).toThrow();
    expect(() =>
      buildLead({ first_name: "A", email: "a@b.co", company_size: "1-50" }),
    ).toThrow();
  });
});
