// Sends [data-crm-form] submissions to /api/lead (which creates a CRM Lead).
// If that fails, the form falls back to its native action (Web3Forms) so the lead is not lost.
export function initLeadForm() {
  document.querySelectorAll("form[data-crm-form]").forEach((form) => {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const submit = form.querySelector('button[type="submit"]');
      if (submit) submit.disabled = true;
      const data = Object.fromEntries(new FormData(form));
      try {
        const res = await fetch("/api/lead", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        if (!res.ok) throw new Error(String(res.status));
        window.location.href = data.redirect || "/thank-you";
      } catch {
        form.submit(); // native fallback; does not re-fire this handler
      }
    });
  });
}
