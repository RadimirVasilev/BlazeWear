// ============================================================
// register.js — BlazeWear Register Page
// ============================================================
document.addEventListener("DOMContentLoaded", async () => {
  const sb = window.sb || window.supabaseClient;

  const form = document.getElementById("registerForm");
  if (!form || !sb) return;

  const emailInput = document.getElementById("regEmail");
  const passInput = document.getElementById("regPassword");
  const pass2Input = document.getElementById("regPassword2");
  const agreeTerms = document.getElementById("agreeTerms");

  const emailError = document.getElementById("regEmailError");
  const passError = document.getElementById("regPassError");
  const pass2Error = document.getElementById("regPass2Error");
  const regMessage = document.getElementById("regMessage");
  const registerBtn = document.getElementById("registerBtn");

  try {
    const { data: { session } } = await sb.auth.getSession();
    if (session) {
      location.href = "profile.html";
      return;
    }
  } catch (_) {}

  function clearErrors() {
    if (emailError) emailError.textContent = "";
    if (passError) passError.textContent = "";
    if (pass2Error) pass2Error.textContent = "";
    if (regMessage) {
      regMessage.textContent = "";
      regMessage.className = "";
    }
  }

  function showMessage(text, type = "error") {
    if (!regMessage) return;
    regMessage.textContent = text;
    regMessage.className = type === "success" ? "auth-success" : "auth-error";
    regMessage.style.marginBottom = "10px";
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearErrors();

    const email = (emailInput?.value || "").trim().toLowerCase();
    const password = passInput?.value || "";
    const password2 = pass2Input?.value || "";

    if (!email) {
      if (emailError) emailError.textContent = "Въведи имейл.";
      return;
    }

    if (password.length < 6) {
      if (passError) passError.textContent = "Паролата трябва да е поне 6 символа.";
      return;
    }

    if (password !== password2) {
      if (pass2Error) pass2Error.textContent = "Паролите не съвпадат.";
      return;
    }

    if (agreeTerms && !agreeTerms.checked) {
      showMessage("Трябва да приемеш условията.");
      return;
    }

    registerBtn.disabled = true;
    registerBtn.textContent = "Регистрация...";

    try {
      const { data, error } = await sb.auth.signUp({
        email,
        password
      });

      if (error) throw error;

      const user = data?.user;

      if (user) {
        const { error: profileError } = await sb
          .from("profiles")
          .upsert(
            [
              {
                id: user.id,
                email: user.email,
                role: 0
              }
            ],
            { onConflict: "id" }
          );

        if (profileError) {
          console.error("Profile insert error:", profileError);
        }
      }

      showMessage("Успешна регистрация! Пренасочване...", "success");

      setTimeout(() => {
        location.href = "profile.html";
      }, 1000);
    } catch (error) {
      console.error(error);

      const msg = (error.message || "").toLowerCase();

      if (msg.includes("already registered") || msg.includes("already been registered")) {
        if (emailError) emailError.textContent = "Този имейл вече е регистриран.";
      } else if (msg.includes("password")) {
        if (passError) passError.textContent = error.message;
      } else {
        showMessage(error.message || "Възникна грешка при регистрацията.");
      }

      registerBtn.disabled = false;
      registerBtn.textContent = "Регистрация";
    }
  });
});