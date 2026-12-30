function lockExactAuthSplit() {
  document.querySelectorAll("[data-rohaa-auth-row], [data-rohaa-auth-left], [data-rohaa-auth-right]").forEach((el) => {
    el.removeAttribute("data-rohaa-auth-row");
    el.removeAttribute("data-rohaa-auth-left");
    el.removeAttribute("data-rohaa-auth-right");
  });

  const pwd = document.querySelector('input[placeholder*="password" i], input[type="password"]');
  if (!pwd) return;

  // Walk up from password input until a sibling contains "Great projects"
  let right = pwd;
  while (right && right !== document.body) {
    const parent = right.parentElement;
    if (parent) {
      const left = Array.from(parent.children).find(
        (child) =>
          child !== right &&
          /Great projects/i.test(child.textContent || "") &&
          !/Welcome to Rohaa/i.test(child.textContent || "")
      );
      if (left) {
        parent.setAttribute("data-rohaa-auth-row", "1");
        left.setAttribute("data-rohaa-auth-left", "1");
        right.setAttribute("data-rohaa-auth-right", "1");
        break;
      }
    }
    right = parent;
  }
}

const observer = new MutationObserver(() => {
  observer.disconnect();
  lockExactAuthSplit();
  observer.observe(document.documentElement, { childList: true, subtree: true });
});
window.addEventListener("DOMContentLoaded", lockExactAuthSplit);
lockExactAuthSplit();
observer.observe(document.documentElement, { childList: true, subtree: true });
