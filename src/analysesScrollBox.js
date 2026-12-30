function tagProjectAnalysesBox() {
  const allBtn = Array.from(document.querySelectorAll("button, span, div")).find(
    (el) =>
      el.children.length === 0 &&
      /^All projects\b/i.test((el.textContent || "").trim())
  );
  if (!allBtn) return;

  let card = allBtn.parentElement;
  while (card && card !== document.body) {
    if (/Project analyses/i.test(card.textContent || "")) {
      break;
    }
    card = card.parentElement;
  }
  if (!card || card === document.body) return;

  card.setAttribute("data-rohaa-analyses-scroll", "1");
  card.style.setProperty("display", "flex", "important");
  card.style.setProperty("flex-direction", "column", "important");
  card.style.setProperty("justify-content", "flex-start", "important");
  card.style.setProperty("align-items", "stretch", "important");
  card.style.setProperty("gap", "14px", "important");
  card.style.setProperty("height", "54vh", "important");
  card.style.setProperty("max-height", "54vh", "important");
  card.style.setProperty("overflow-y", "auto", "important");
  card.style.setProperty("overflow-x", "hidden", "important");
  card.style.setProperty("overscroll-behavior", "contain", "important");

  card.querySelectorAll("*").forEach((el) => {
    const tag = el.tagName;
    if (tag === "INPUT" || tag === "SELECT" || tag === "OPTION" || tag === "SVG" || tag === "PATH") {
      return;
    }
    el.style.setProperty("margin-top", "0px", "important");
    el.style.setProperty("min-height", "0px", "important");
    const st = window.getComputedStyle(el);
    if (st.display.includes("flex") && st.flexDirection === "column") {
      el.style.setProperty("justify-content", "flex-start", "important");
      el.style.setProperty("flex", "0 0 auto", "important");
      el.style.setProperty("height", "auto", "important");
      el.style.setProperty("gap", "12px", "important");
    } else if (st.display.includes("grid")) {
      el.style.setProperty("align-content", "start", "important");
      el.style.setProperty("grid-template-rows", "none", "important");
      el.style.setProperty("height", "auto", "important");
      el.style.setProperty("row-gap", "12px", "important");
    }
  });
}

new MutationObserver(tagProjectAnalysesBox).observe(document.documentElement, {
  childList: true,
  subtree: true
});
window.addEventListener("DOMContentLoaded", tagProjectAnalysesBox);
tagProjectAnalysesBox();
