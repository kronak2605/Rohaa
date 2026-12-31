function centerWelcomeHeadings() {
  const els = Array.from(document.querySelectorAll("h1, h2, h3, h4, p, div, span")).filter(
    (el) =>
      el.children.length === 0 &&
      /^(Welcome back|Welcome to Rohaa)$/i.test((el.textContent || "").trim())
  );

  els.forEach((heading) => {
    heading.classList.add("rohaa-welcome-center");
    const next = heading.nextElementSibling;
    if (
      next &&
      /Sign in to continue|Your workspace for clearer/i.test(next.textContent || "")
    ) {
      next.classList.add("rohaa-welcome-center");
    }
  });
}

const welcomeObserver = new MutationObserver(() => {
  welcomeObserver.disconnect();
  centerWelcomeHeadings();
  welcomeObserver.observe(document.documentElement, { childList: true, subtree: true });
});

window.addEventListener("DOMContentLoaded", centerWelcomeHeadings);
centerWelcomeHeadings();
welcomeObserver.observe(document.documentElement, { childList: true, subtree: true });
