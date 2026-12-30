function bindShrinkLoadTick() {
  document.addEventListener(
    "click",
    (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      if (btn.dataset.rohaaBypass === "1") {
        delete btn.dataset.rohaaBypass;
        return;
      }

      const label = (btn.textContent || "").trim();
      const isNewBrief = /New project brief/i.test(label);
      const isSignInSubmit =
        /^Sign in$/i.test(label) &&
        (btn.classList.contains("rohaa-signin-submit-pos") ||
          btn.type === "submit" ||
          Boolean(
            document.querySelector('input[type="password"], input[placeholder*="password" i]')
              ?.compareDocumentPosition(btn) & Node.DOCUMENT_POSITION_FOLLOWING
          ));

      if ((!isNewBrief && !isSignInSubmit) || btn.dataset.rohaaAnimating === "1") {
        return;
      }

      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();

      const rect = btn.getBoundingClientRect();
      btn.dataset.rohaaAnimating = "1";
      btn.style.width = `${Math.round(rect.width)}px`;
      btn.style.height = `${Math.round(rect.height)}px`;

      btn.getBoundingClientRect();
      btn.classList.add("rohaa-stage-round");

      window.setTimeout(() => {
        btn.classList.add("rohaa-stage-load");
      }, 300);

      window.setTimeout(() => {
        btn.classList.remove("rohaa-stage-load");
        btn.classList.add("rohaa-stage-tick");
      }, 900);

      window.setTimeout(() => {
        btn.classList.remove("rohaa-stage-round", "rohaa-stage-load", "rohaa-stage-tick");
        btn.style.width = "";
        btn.style.height = "";
        delete btn.dataset.rohaaAnimating;
        btn.dataset.rohaaBypass = "1";
        btn.click();
      }, 1380);
    },
    true
  );
}

if (!window.__rohaaShrinkLoadTickBound) {
  window.__rohaaShrinkLoadTickBound = true;
  bindShrinkLoadTick();
}
