// 🔥 ВАЖНО: взима сесията от reset линка
const hash = window.location.hash;

if (hash && hash.includes("access_token")) {
  const params = new URLSearchParams(hash.substring(1));
  const access_token = params.get("access_token");
  const refresh_token = params.get("refresh_token");

  if (access_token && refresh_token) {
    const sb = window.sb || window.supabaseClient;

    sb.auth.setSession({
      access_token,
      refresh_token
    });
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const sb = window.sb || window.supabaseClient;

  const form = document.getElementById("resetPasswordForm");
  const newPassword = document.getElementById("newPassword");
  const confirmPassword = document.getElementById("confirmPassword");
  const newPasswordError = document.getElementById("newPasswordError");
  const confirmPasswordError = document.getElementById("confirmPasswordError");
  const resetMessage = document.getElementById("resetMessage");
  const resetBtn = document.getElementById("resetBtn");

  function clearErrors() {
    if (newPasswordError) newPasswordError.textContent = "";
    if (confirmPasswordError) confirmPasswordError.textContent = "";
    if (resetMessage) {
      resetMessage.textContent = "";
      resetMessage.className = "";
    }
  }

  function showMessage(text, isSuccess = false) {
    if (!resetMessage) return;
    resetMessage.textContent = text;
    resetMessage.className = isSuccess ? "auth-success" : "auth-error";
  }

  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearErrors();

    const pass1 = (newPassword?.value || "").trim();
    const pass2 = (confirmPassword?.value || "").trim();

    if (pass1.length < 6) {
      newPasswordError.textContent = "Паролата трябва да е поне 6 символа.";
      return;
    }

    if (pass1 !== pass2) {
      confirmPasswordError.textContent = "Паролите не съвпадат.";
      return;
    }

    resetBtn.disabled = true;
    resetBtn.textContent = "Запазване...";

    const { error } = await sb.auth.updateUser({
      password: pass1
    });

    resetBtn.disabled = false;
    resetBtn.textContent = "Запази новата парола";

    if (error) {
      showMessage("Грешка: " + error.message);
      return;
    }

    showMessage("Паролата е сменена успешно! Пренасочваме...", true);

    setTimeout(() => {
      location.href = "login.html";
    }, 1500);
  });
});