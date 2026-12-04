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
  phone_number: "mobile_no",
};

// Fields with no standard CRM Lead column go into a note on the lead instead,
// so the CRM needs no custom fields.
const NOTE_FIELDS = {
  subject: "Form",
  interest: "Interest",
  timeline: "Timeline",
  current_systems: "Current systems",
  message: "Message",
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

export function buildNote(body) {
  const lines = Object.entries(NOTE_FIELDS)
    .map(([k, label]) => [label, String(body[k] ?? "").trim()])
    .filter(([, v]) => v)
    .map(
      ([label, v]) => `<p><b>${label}:</b> ${escapeHtml(v.slice(0, 2000))}</p>`,
    );
  if (body.privacy_consent) lines.push("<p><b>Privacy consent:</b> yes</p>");
  return lines.join("");
}

const escapeHtml = (v) =>
  v.replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }
  let body, lead;
  try {
    body =
      typeof req.body === "string"
        ? JSON.parse(req.body || "{}")
        : req.body || {};
    // Honeypot: pretend success so bots learn nothing.
    if (body.botcheck) return res.status(200).json({ ok: true });
    lead = buildLead(body);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }

  const { CRM_BASE_URL, CRM_API_KEY, CRM_API_SECRET } = process.env;
  if (!CRM_BASE_URL || !CRM_API_KEY || !CRM_API_SECRET) {
    console.error("CRM env vars missing");
    return res.status(500).json({ error: "CRM not configured" });
  }

  const base = CRM_BASE_URL.replace(/\/+$/, "");
  const post = async (doctype, data) => {
    const r = await fetch(
      `${base}/api/resource/${encodeURIComponent(doctype)}`,
      {
        method: "POST",
        headers: {
          Authorization: `token ${CRM_API_KEY}:${CRM_API_SECRET}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(data),
        // Fail fast so the browser can fall back to Web3Forms.
        signal: AbortSignal.timeout(8000),
      },
    );
    // Status only: Frappe error bodies can echo submitted emails/phones.
    if (!r.ok) throw new Error(`${doctype} rejected: ${r.status}`);
    return (await r.json()).data;
  };

  try {
    const created = await post("CRM Lead", lead);
    const content = buildNote(body);
    if (content) {
      await post("FCRM Note", {
        title: body.subject || "Website inquiry",
        content,
        reference_doctype: "CRM Lead",
        reference_docname: created.name,
      });
    }
    return res.status(200).json({ ok: true });
  } catch (err) {
    // Note failure also lands here: browser falls back so no detail is lost.
    console.error("CRM request failed", err.message);
    return res.status(502).json({ error: "CRM error" });
  }
}
