function boxLeftTaglineColumn() {
  if (document.querySelector('input[type="password"]')) return;
  const tagline = document.querySelector(".hero-tagline, h1");
  if (!tagline) return;

  let col = tagline.parentElement;
  while (col && col !== document.body) {
    const parent = col.parentElement;
    if (
      parent &&
      parent.children.length === 2 &&
      /Welcome to your workspace|Project analyses/i.test(parent.children[1].textContent || "")
    ) {
      col.setAttribute("data-rohaa-left-box", "1");
      return;
    }
    col = parent;
  }
}

new MutationObserver(boxLeftTaglineColumn).observe(document.documentElement, {
  childList: true,
  subtree: true
});
window.addEventListener("DOMContentLoaded", boxLeftTaglineColumn);
boxLeftTaglineColumn();
