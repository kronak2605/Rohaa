function spaceAuthTabs() {
  const buttons = Array.from(document.querySelectorAll("button"));
  const signInTab = buttons.find((b) => /^Sign in$/i.test((b.textContent || "").trim()));
  const createTab = buttons.find((b) => /^Create account$/i.test((b.textContent || "").trim()));
  if (!signInTab || !createTab) return;

  let parent = signInTab.parentElement;
  while (parent && parent !== document.body && !parent.contains(createTab)) {
    parent = parent.parentElement;
  }
  if (parent && parent !== document.body) {
    parent.classList.add("rohaa-auth-tabs-gap");
  }
}

const tabsObserver = new MutationObserver(() => {
  tabsObserver.disconnect();
  spaceAuthTabs();
  tabsObserver.observe(document.documentElement, { childList: true, subtree: true });
});

window.addEventListener("DOMContentLoaded", spaceAuthTabs);
spaceAuthTabs();
tabsObserver.observe(document.documentElement, { childList: true, subtree: true });
