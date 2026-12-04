import { describe, it, expect, vi } from "vitest";
import handler, { buildLead, buildNote } from "../api/lead.js";

describe("api/lead buildLead", () => {
  it("maps website fields to CRM Lead fields and drops empties", () => {
    const lead = buildLead({
      first_name: " Ada ",
      email: "ada@example.com",
      company_name: "Acme",
      company_size: "11-50",
      last_name: "",
      access_key: "ignored",
    });
    expect(lead).toEqual({
      first_name: "Ada",
      email: "ada@example.com",
      organization: "Acme",
      no_of_employees: "11-50",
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

describe("api/lead handler", () => {
  const res = () => {
    const r = { headers: {} };
    r.setHeader = () => r;
    r.status = (c) => ((r.code = c), r);
    r.json = (b) => ((r.body = b), r);
    return r;
  };
  const env = {
    CRM_BASE_URL: "https://crm.test/",
    CRM_API_KEY: "k",
    CRM_API_SECRET: "s",
  };

  it("puts non-standard fields in an escaped note", () => {
    const note = buildNote({
      subject: "Demo Request",
      message: "<b>hi</b>",
      privacy_consent: "on",
    });
    expect(note).toContain("Demo Request");
    expect(note).toContain("&lt;b&gt;hi&lt;/b&gt;");
    expect(note).toContain("Privacy consent");
    expect(buildNote({})).toBe("");
  });

  it("405 on GET, 400 on non-JSON body, 200 on honeypot", async () => {
    let r = res();
    await handler({ method: "GET" }, r);
    expect(r.code).toBe(405);
    r = res();
    await handler({ method: "POST", body: "not json" }, r);
    expect(r.code).toBe(400);
    r = res();
    await handler({ method: "POST", body: { botcheck: "x" } }, r);
    expect(r.code).toBe(200);
  });

  it("500 without env, 502 on CRM error, 200 on success", async () => {
    const body = { first_name: "A", email: "a@b.co" };
    let r = res();
    await handler({ method: "POST", body }, r);
    expect(r.code).toBe(500);

    Object.assign(process.env, env);
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    fetchSpy.mockResolvedValueOnce({ ok: false, status: 417 });
    r = res();
    await handler({ method: "POST", body }, r);
    expect(r.code).toBe(502);

    fetchSpy.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: { name: "L-1" } }),
    });
    fetchSpy.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: {} }),
    });
    r = res();
    await handler({ method: "POST", body: { ...body, message: "hi" } }, r);
    expect(r.code).toBe(200);
    expect(fetchSpy.mock.calls[2][0]).toContain("FCRM%20Note");
    expect(JSON.parse(fetchSpy.mock.calls[2][1].body).reference_docname).toBe(
      "L-1",
    );
    expect(fetchSpy.mock.calls[1][0]).toBe(
      "https://crm.test/api/resource/CRM%20Lead",
    );
    fetchSpy.mockRestore();
    for (const k of Object.keys(env)) delete process.env[k];
  });
});
