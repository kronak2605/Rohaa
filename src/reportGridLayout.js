function buildExactReportLayout() {
  const pageText = document.body.innerText || "";
  const isReportPage = /Original client message/i.test(pageText);
  const existing = document.getElementById("rohaa-exact-report-shell");

  if (!isReportPage) {
    if (existing) existing.remove();
    return;
  }

  if (existing) return;

  const shell = document.createElement("div");
  shell.id = "rohaa-exact-report-shell";
  shell.className = "rohaa-exact-shell rohaa-exact-overlay";

  shell.innerHTML = `
    <div class="rohaa-exact-header">
      <div>
        <h1 class="rohaa-exact-title">Restaurant Website</h1>
        <p class="rohaa-exact-meta">Project ID: RH-2026-104 · Last Updated: 29 Dec 2026</p>
      </div>
      <div class="rohaa-exact-actions">
        <button type="button" class="rohaa-exact-btn" id="rohaa-back-btn">← Back</button>
        <button type="button" class="rohaa-exact-btn" id="rohaa-export-json-btn">Export Evidence JSON</button>
        <button type="button" class="rohaa-exact-btn" id="rohaa-print-pdf-btn">Print / Save PDF</button>
      </div>
    </div>

    <div class="rohaa-exact-pills">
      <div class="rohaa-exact-pill is-green"><span>Confirmed:</span><strong id="rohaa-cnt-confirmed">4</strong></div>
      <div class="rohaa-exact-pill is-red"><span>Excluded:</span><strong id="rohaa-cnt-excluded">1</strong></div>
      <div class="rohaa-exact-pill is-amber"><span>Unclear:</span><strong id="rohaa-cnt-unclear">1</strong></div>
      <div class="rohaa-exact-pill is-slate"><span>Missing decision:</span><strong id="rohaa-cnt-missing">1</strong></div>
      <div class="rohaa-exact-pill is-green"><span>Unsupported confirmed:</span><strong id="rohaa-cnt-unsupported">0</strong></div>
    </div>

    <div class="rohaa-exact-grid">
      <section class="rohaa-exact-card">
        <div class="rohaa-exact-kicker">Report 1 / Feature 1</div>
        <h2 class="rohaa-exact-card-title">Evidence-Linked Brief</h2>
        <div id="rohaa-brief-list" class="rohaa-exact-brief-list">
          <div class="rohaa-exact-row">
            <div>
              <strong>Client Photos</strong>
              <p>"I'll send the food photos this week."</p>
            </div>
            <span class="rohaa-exact-tag is-green">Confirmed</span>
          </div>
          <div class="rohaa-exact-row">
            <div>
              <strong>Online Ordering</strong>
              <p>"Let customers order online"</p>
            </div>
            <span class="rohaa-exact-tag is-green">Confirmed</span>
          </div>
          <div class="rohaa-exact-row">
            <div>
              <strong>Online Payments</strong>
              <p>"no online payments for now."</p>
            </div>
            <span class="rohaa-exact-tag is-red">Excluded</span>
          </div>
          <div class="rohaa-exact-row">
            <div>
              <strong>Launch Deadline</strong>
              <p>"We need it ASAP."</p>
            </div>
            <span class="rohaa-exact-tag is-amber">Unclear</span>
          </div>
        </div>
      </section>

      <section class="rohaa-exact-card">
        <div class="rohaa-exact-kicker">Report 2 / Feature 2</div>
        <h2 class="rohaa-exact-card-title">Expectation Gap Simulator</h2>
        <div class="rohaa-exact-subhead">Gap Analysis</div>
        <p class="rohaa-exact-quote">"Let customers order online"</p>
        <div class="rohaa-exact-vs-row">
          <div class="rohaa-exact-option">
            <span class="rohaa-exact-opt-kicker">Option A</span>
            <strong>Staff Approval</strong>
            <p>Step 1 – Approved request handler</p>
          </div>
          <span class="rohaa-exact-vs">VS</span>
          <div class="rohaa-exact-option">
            <span class="rohaa-exact-opt-kicker">Option B</span>
            <strong>Automatic Confirmation</strong>
            <p>Step 2 – Automatic confirmation</p>
          </div>
        </div>
        <div class="rohaa-exact-subhead">Clarification</div>
        <p class="rohaa-exact-quote">Which order confirmation process do you prefer: staff approval or automatic confirmation?</p>
      </section>

      <section class="rohaa-exact-card">
        <div class="rohaa-exact-kicker">Report 3 / Feature 3</div>
        <h2 class="rohaa-exact-card-title">Contradiction Detection</h2>
        <div class="rohaa-exact-alert">
          <strong>Contradiction Detected</strong>
          <p>"We need a website with three pages:" vs "Include Home, Menu, About and Contact."</p>
        </div>
        <div class="rohaa-exact-subhead">Resolution</div>
        <p class="rohaa-exact-quote">Should two sections share one page, or should the website contain four pages?</p>
      </section>
    </div>

    <div class="rohaa-exact-footer-box">
      <label class="rohaa-exact-footer-label" for="rohaa-clarify-reply-input">
        New input (paste client clarification replies to update brief)
      </label>
      <div class="rohaa-exact-footer-row">
        <input
          id="rohaa-clarify-reply-input"
          type="text"
          class="rohaa-exact-input"
          placeholder="Paste client response here..."
        />
        <button type="button" class="rohaa-exact-submit" id="rohaa-update-brief-btn">
          Analysis → Update Living Brief
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(shell);

  shell.querySelector("#rohaa-back-btn").addEventListener("click", () => {
    const realBack = Array.from(document.querySelectorAll("button, a")).find(
      (el) => el.id !== "rohaa-back-btn" && /Back to workspace/i.test((el.textContent || "").trim())
    );
    shell.remove();
    if (realBack) realBack.click();
  });

  shell.querySelector("#rohaa-export-json-btn").addEventListener("click", () => {
    const payload = {
      project: "Restaurant Website",
      projectId: "RH-2026-104",
      lastUpdated: "29 Dec 2026",
      evidenceItems: Array.from(
        shell.querySelectorAll("#rohaa-brief-list .rohaa-exact-row")
      ).map((row) => ({
        title: row.querySelector("strong")?.textContent || "",
        quote: row.querySelector("p")?.textContent || "",
        status: row.querySelector(".rohaa-exact-tag")?.textContent || ""
      }))
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "rohaa-evidence.json";
    a.click();
    URL.revokeObjectURL(url);
  });

  shell.querySelector("#rohaa-print-pdf-btn").addEventListener("click", () => {
    window.print();
  });

  shell.querySelector("#rohaa-update-brief-btn").addEventListener("click", () => {
    const input = shell.querySelector("#rohaa-clarify-reply-input");
    const reply = (input.value || "").trim();
    if (!reply) return;

    const list = shell.querySelector("#rohaa-brief-list");
    const row = document.createElement("div");
    row.className = 'rohaa-exact-row';
    row.innerHTML = "<div><strong>Client Clarification</strong><p>\"" + esc(reply) + "\"</p></div><span class=\"rohaa-exact-tag is-green\">Confirmed</span>";
    list.appendChild(row);

    const cntEl = shell.querySelector("#rohaa-cnt-confirmed");
    cntEl.textContent = String(Number(cntEl.textContent || 0) + 1);
    input.value = "";
  });
}

function syncReportOverlayTop() {
  const nav = document.querySelector("header, nav");
  if (!nav) return;
  const bottom = Math.max(0, Math.round(nav.getBoundingClientRect().bottom));
  document.documentElement.style.setProperty("--rohaa-nav-bottom", bottom + "px");
}

const exactObserver = new MutationObserver(() => {
  exactObserver.disconnect();
  buildExactReportLayout();
  exactObserver.observe(document.documentElement, { childList: true, subtree: true });
});

window.addEventListener("DOMContentLoaded", buildExactReportLayout);
window.addEventListener("resize", syncReportOverlayTop);
setInterval(syncReportOverlayTop, 250);
syncReportOverlayTop();
buildExactReportLayout();
exactObserver.observe(document.documentElement, { childList: true, subtree: true });