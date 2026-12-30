function attachAuthTabSlide() {
  const buttons = Array.from(document.querySelectorAll("button"));
  const signInTab = buttons.find((b) => /^Sign in$/i.test((b.textContent || "").trim()));
  const createTab = buttons.find((b) => /^Create account$/i.test((b.textContent || "").trim()));
  if (!signInTab || !createTab) return;

  const card = document.querySelector('[data-rohaa-auth-right="1"] > *');
  if (!card) return;

  if (!signInTab.dataset.rohaaSlideBound) {
    signInTab.dataset.rohaaSlideBound = "1";
    signInTab.addEventListener("click", () => {
      window.__rohaaAuthSlideDir = "left";
    });
  }

  if (!createTab.dataset.rohaaSlideBound) {
    createTab.dataset.rohaaSlideBound = "1";
    createTab.addEventListener("click", () => {
      window.__rohaaAuthSlideDir = "right";
    });
  }

  const form = card.querySelector("form");
  if (!form) return;

  const mode = form.querySelector('input[placeholder*="Full name" i], input[placeholder*="Re-enter your password" i]')
    ? "create"
    : "signin";

  if (form.dataset.rohaaActiveMode !== mode) {
    form.dataset.rohaaActiveMode = mode;
    const dir = window.__rohaaAuthSlideDir || (mode === "create" ? "right" : "left");
    const cls = dir === "right" ? "rohaa-slide-in-right" : "rohaa-slide-in-left";

    form.classList.remove("rohaa-slide-in-right", "rohaa-slide-in-left");
    void form.offsetWidth;
    form.classList.add(cls);
  }
}

const slideObserver = new MutationObserver(() => {
  slideObserver.disconnect();
  attachAuthTabSlide();
  slideObserver.observe(document.documentElement, { childList: true, subtree: true });
});

window.addEventListener("DOMContentLoaded", attachAuthTabSlide);
attachAuthTabSlide();
slideObserver.observe(document.documentElement, { childList: true, subtree: true });
