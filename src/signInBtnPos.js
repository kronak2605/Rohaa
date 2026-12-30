function positionSignInSubmit() {
  const pwd = document.querySelector('input[placeholder*="password" i], input[type="password"]');
  if (!pwd) return;

  const container = pwd.closest("form") || pwd.closest('[data-rohaa-auth-right="1"]');
  if (!container) return;

  const buttons = Array.from(container.querySelectorAll("button"));
  const submitBtn = buttons.find((btn) => {
    const label = (btn.textContent || "").trim();
    if (!/^Sign in$/i.test(label)) return false;
    return Boolean(pwd.compareDocumentPosition(btn) & Node.DOCUMENT_POSITION_FOLLOWING);
  });

  if (!submitBtn) return;
  submitBtn.classList.add("rohaa-signin-submit-pos");

  const parent = submitBtn.parentElement;
  if (parent && parent.children.length === 1) {
    parent.classList.add("rohaa-signin-submit-row");
  }
}

new MutationObserver(positionSignInSubmit).observe(document.documentElement, {
  childList: true,
  subtree: true
});
window.addEventListener("DOMContentLoaded", positionSignInSubmit);
positionSignInSubmit();
