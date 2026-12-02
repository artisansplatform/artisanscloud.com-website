// Website inquiry forms -> Frappe CRM Lead. Credentials stay server-side.
// Env: CRM_BASE_URL (e.g. https://crm.example.com), CRM_API_KEY, CRM_API_SECRET.

// website form field -> CRM Lead field
const FIELD_MAP = {
  first_name: "first_name",
  last_name: "last_name",
  email: "email",
  company_name: "organization",
  role: "job_title",
  company_size: "no_of_employees",
  phone_number: "phone",
  timeline: "custom_timeline",
  current_systems: "custom_current_systems",
  interest: "custom_interest",
  message: "custom_message",
};

const COMPANY_SIZES = [
  "1-10",
  "11-50",
  "51-200",
  "201-500",
  "501-1000",
  "1000+",
];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function buildLead(body) {
  const lead = {};
  for (const [from, to] of Object.entries(FIELD_MAP)) {
    const value = String(body[from] ?? "").trim();
    if (value) lead[to] = value.slice(0, 2000);
  }
  if (!lead.first_name) throw new Error("first_name is required");
  if (!EMAIL_RE.test(lead.email || ""))
    throw new Error("valid email is required");
  if (lead.no_of_employees && !COMPANY_SIZES.includes(lead.no_of_employees)) {
    throw new Error("invalid company_size");
  }
  return lead;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }
  const body =
    typeof req.body === "string"
      ? JSON.parse(req.body || "{}")
      : req.body || {};

  // Honeypot: pretend success so bots learn nothing.
  if (body.botcheck) return res.status(200).json({ ok: true });

  let lead;
  try {
    lead = buildLead(body);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }

  const { CRM_BASE_URL, CRM_API_KEY, CRM_API_SECRET } = process.env;
  if (!CRM_BASE_URL || !CRM_API_KEY || !CRM_API_SECRET) {
    console.error("CRM env vars missing");
    return res.status(500).json({ error: "CRM not configured" });
  }

  try {
    const crmRes = await fetch(
      `${CRM_BASE_URL.replace(/\/+$/, "")}/api/resource/CRM%20Lead`,
      {
        method: "POST",
        headers: {
          Authorization: `token ${CRM_API_KEY}:${CRM_API_SECRET}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(lead),
      },
    );
    if (!crmRes.ok) {
      console.error(
        "CRM rejected lead",
        crmRes.status,
        (await crmRes.text()).slice(0, 500),
      );
      return res.status(502).json({ error: "CRM error" });
    }
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error("CRM request failed", err.message);
    return res.status(502).json({ error: "CRM unreachable" });
  }
}
