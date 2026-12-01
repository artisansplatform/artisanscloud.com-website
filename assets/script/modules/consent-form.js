// Disables the submit button until the privacy consent checkbox is ticked.
// The button ships enabled in HTML (the checkbox is `required`), so the form still works without JS.
export function initConsentForm() {
  document.querySelectorAll("form[data-consent-form]").forEach((form) => {
    const box = form.querySelector('input[name="privacy_consent"]');
    const submit = form.querySelector('button[type="submit"]');
    if (!box || !submit) return;
    const sync = () => {
      submit.disabled = !box.checked;
    };
    box.addEventListener("change", sync);
    form.addEventListener("reset", () => setTimeout(sync));
    // Also re-sync when the browser restores form state from the back/forward cache.
    window.addEventListener("pageshow", sync);
    sync();
  });
}
