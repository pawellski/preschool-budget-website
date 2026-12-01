const VALID_HASH = "140684dfcf6d5228f65ea3ba7dae398f7f82ff564dfaccdd86f82b755fe7b20c";

const form = document.getElementById("login-form");

const input = document.getElementById("password-input");
const error = document.getElementById("login-error");

async function sha256(str) {
  const enc = new TextEncoder().encode(str);
  const buffer = await crypto.subtle.digest("SHA-256", enc);
  return [...new Uint8Array(buffer)]
    .map(x => x.toString(16).padStart(2, "0"))
    .join("");
}

function showError(message) {
  error.textContent = message;
  error.hidden = false;
  input.setAttribute("aria-invalid", "true");
  input.focus();
}

function clearError() {
  error.hidden = true;
  input.removeAttribute("aria-invalid");
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const password = input.value;

  if (!password) {
    showError("Wpisz hasło.");
    return;
  }

  const hash = await sha256(password);
  if (hash === VALID_HASH) {
    sessionStorage.setItem("pass", password);
    window.location.href = newestYearPageUrl();
  } else {
    showError("Nieprawidłowe hasło. Spróbuj ponownie.");
  }
});

input.addEventListener("input", clearError);

const revealToggle = document.querySelector(".reveal-toggle");
revealToggle.addEventListener("click", () => {
  const show = input.type === "password";
  input.type = show ? "text" : "password";
  revealToggle.textContent = show ? "Ukryj" : "Pokaż";
  revealToggle.setAttribute("aria-pressed", String(show));
  
  input.focus();
});
