function positionSignInSubmit() {
  const pwd = document.querySelector(
    'input[placeholder*="password" i], input[type="password"]'
  );
  if (!pwd) return;

  const container =
    pwd.closest("form") ||
    pwd.closest('[data-rohaa-auth-right="1"]') ||
    document.body;

  const submitBtn = Array.from(container.querySelectorAll("button")).find((btn) => {
    const label = (btn.textContent || "").trim();
    if (!/^Sign in$/i.test(label)) return false;
    return Boolean(
      pwd.compareDocumentPosition(btn) & Node.DOCUMENT_POSITION_FOLLOWING
    );
  });

  if (submitBtn) {
    submitBtn.classList.add("rohaa-signin-submit-pos");
    const row = submitBtn.parentElement;
    if (row && row !== container && row.tagName !== "FORM") {
      row.classList.add("rohaa-signin-action-row");
    }
  }
}

const submitObserver = new MutationObserver(() => {
  submitObserver.disconnect();
  positionSignInSubmit();
  submitObserver.observe(document.documentElement, { childList: true, subtree: true });
});

window.addEventListener("DOMContentLoaded", positionSignInSubmit);
positionSignInSubmit();
submitObserver.observe(document.documentElement, { childList: true, subtree: true });
