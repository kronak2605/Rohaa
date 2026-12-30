function ensureSignInUsernameAndPassword() {
  const pwd = document.querySelector(
    'input[placeholder*="password" i], input[type="password"]'
  );
  if (!pwd) return;

  const scope =
    pwd.closest("form") ||
    pwd.closest('[data-rohaa-auth-right="1"]') ||
    document.body;

  const isCreateAccount =
    scope.querySelectorAll('input[placeholder*="password" i], input[type="password"]').length > 1 ||
    Array.from(scope.querySelectorAll('button[type="submit"]')).some((b) =>
      /create account/i.test((b.textContent || "").trim())
    );

  const injected = scope.querySelector("#rohaa-signin-id-wrap");
  if (isCreateAccount) {
    if (injected) injected.remove();
    return;
  }

  // Find the row holding the password input (and its Show button, if wrapped)
  let pwdRow = pwd;
  if (
    pwd.parentElement &&
    pwd.parentElement !== scope &&
    pwd.parentElement.querySelectorAll("input").length === 1
  ) {
    pwdRow = pwd.parentElement;
  }

  // Rename any mislabeled "Username" text right above the password row to "Password"
  const prev = pwdRow.previousElementSibling;
  if (prev && /^username$/i.test((prev.textContent || "").trim())) {
    prev.textContent = "Password";
    prev.classList.add("rohaa-pwd-label");
  }

  // Ensure a Password label sits directly above pwdRow
  let pwdLabel =
    prev && /password/i.test((prev.textContent || "").trim())
      ? prev
      : scope.querySelector(".rohaa-pwd-label");

  if (!pwdLabel) {
    pwdLabel = document.createElement("label");
    pwdLabel.className = "rohaa-pwd-label";
    pwdLabel.textContent = "Password";
    if (pwd.id) pwdLabel.htmlFor = pwd.id;
    pwdRow.parentElement.insertBefore(pwdLabel, pwdRow);
  }

  // Insert the Username or email box directly above the Password label if missing
  if (!injected) {
    const wrap = document.createElement("div");
    wrap.id = "rohaa-signin-id-wrap";
    wrap.className = "rohaa-signin-id-wrap";

    const label = document.createElement("label");
    label.htmlFor = "rohaa-signin-id-input";
    label.textContent = "Username or email";

    const input = document.createElement("input");
    input.id = "rohaa-signin-id-input";
    input.name = "identifier";
    input.type = "text";
    input.placeholder = "Enter your username or email";
    input.autocomplete = "username";

    wrap.appendChild(label);
    wrap.appendChild(input);

    pwdLabel.parentElement.insertBefore(wrap, pwdLabel);
  }
}

const signInObserver = new MutationObserver(() => {
  signInObserver.disconnect();
  ensureSignInUsernameAndPassword();
  signInObserver.observe(document.documentElement, { childList: true, subtree: true });
});

window.addEventListener("DOMContentLoaded", ensureSignInUsernameAndPassword);
ensureSignInUsernameAndPassword();
signInObserver.observe(document.documentElement, { childList: true, subtree: true });
