// Pinball and Ridgeline share the same browser unlock. Return true while
// waiting for the form. An existing unlock lets the caller start immediately.
window.BigSkyGate = function requirePassword(onUnlock) {
  const gate = document.getElementById("password-gate");
  const form = document.getElementById("password-gate-form");
  const input = document.getElementById("password-gate-input");
  const error = document.getElementById("password-gate-error");
  const key = "bsh-unlocked";
  try {
    if (localStorage.getItem(key) === "1") {
      gate.classList.add("hidden");
      return false;
    }
  } catch {
    // A private browser can still verify the password on this visit.
  }

  let checking = false;
  input.addEventListener("input", () => {
    error.textContent = "";
  });
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (checking) return;
    checking = true;
    error.textContent = "";
    const normalized = input.value.trim().toLowerCase();
    input.value = "";
    let hash;
    try {
      const digest = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(normalized));
      hash = [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, "0")).join("");
    } catch {
      error.textContent = "Password verification unavailable";
      checking = false;
      return;
    }
    if (hash !== "27a0f645e20497a65f997aef769b2c72324d983a92faac73e9cd467173466641") {
      checking = false;
      error.textContent = "Wrong password";
      form.classList.remove("shake");
      void form.offsetWidth;
      form.classList.add("shake");
      input.focus();
      return;
    }
    try {
      localStorage.setItem(key, "1");
    } catch {
      // The gate stays open for the current page.
    }
    gate.classList.add("hidden");
    onUnlock();
  });
  return true;
};
