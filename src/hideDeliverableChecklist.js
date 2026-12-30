function hideDeliverableChecklist() {
  const pageText = document.body.innerText || "";
  if (!/Original client message/i.test(pageText)) return;

  Array.from(document.querySelectorAll("button, a")).forEach((el) => {
    if (/copy\s+checklist/i.test((el.textContent || "").trim())) {
      el.classList.add("rohaa-hide-checklist");
    }
  });

  const headings = Array.from(document.querySelectorAll("h1, h2, h3, h4, h5, p, div, span, strong")).filter(
    (el) => {
      if (el.children.length > 0) return false;
      const t = (el.textContent || "").trim();
      return t.length <= 45 && /deliverables?\s*check\s*-?\s*list/i.test(t);
    }
  );

  headings.forEach((heading) => {
    let target = heading;
    let cur = heading.parentElement;
    while (cur && cur !== document.body && cur.tagName !== "MAIN") {
      const txt = cur.textContent || "";
      if (
        /Evidence-Linked Brief|Expectation Gap Simulator|Contradiction Detection|Original client message|Copy brief/i.test(txt) ||
        cur.querySelector(".rohaa-single-report-box")
      ) {
        break;
      }
      target = cur;
      cur = cur.parentElement;
    }
    target.classList.add("rohaa-hide-checklist");
  });
}

const checklistObserver = new MutationObserver(() => {
  checklistObserver.disconnect();
  hideDeliverableChecklist();
  checklistObserver.observe(document.documentElement, { childList: true, subtree: true });
});

window.addEventListener("DOMContentLoaded", hideDeliverableChecklist);
hideDeliverableChecklist();
checklistObserver.observe(document.documentElement, { childList: true, subtree: true });
