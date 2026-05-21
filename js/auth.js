document.addEventListener("DOMContentLoaded", async () => {
  const wrap = document.getElementById("accountWrap");
  const btn = document.getElementById("accountBtn");
  const actions = document.getElementById("accountActions");

  const supabase = window.sb || window.supabaseClient;
  if (!wrap || !btn || !actions || !supabase) return;

  const pop = wrap.querySelector(".account-pop");

  function openMenu() {
    wrap.classList.add("open");
    btn.setAttribute("aria-expanded", "true");
  }

  function closeMenu() {
    wrap.classList.remove("open");
    btn.setAttribute("aria-expanded", "false");
  }

  function esc(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function renderGuest() {
    actions.innerHTML = `
      <a class="account-action primary" href="login.html">Влез в акаунта си</a>
      <a class="account-action" href="register.html">Нов акаунт</a>
    `;
  }

  function renderUser(user, isAdmin, name) {
    const displayName = String(name || "").trim() || user?.email || "Потребител";

    if (isAdmin) {
      actions.innerHTML = `
        <div class="account-user-name">${esc(displayName)}</div>
        <div class="account-row two">
          <a class="account-action primary" href="profile.html">Профил</a>
          <a class="account-action admin" href="admin.html">Админ панел</a>
        </div>
        <button class="account-action logout" id="accountLogoutBtn" type="button">Изход</button>
      `;
    } else {
      actions.innerHTML = `
        <div class="account-user-name">${esc(displayName)}</div>
        <div class="account-row one">
          <a class="account-action primary only-profile" href="profile.html">Профил</a>
        </div>
        <button class="account-action logout" id="accountLogoutBtn" type="button">Изход</button>
      `;
    }

    const logoutBtn = document.getElementById("accountLogoutBtn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", async () => {
        await supabase.auth.signOut();
        closeMenu();
        location.href = "index.html";
      });
    }
  }

  async function getCurrentUserWithRole() {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    const user = authData?.user || null;

    if (authError || !user) {
      return { user: null, isAdmin: false, name: null };
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role, full_name")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      console.error("profiles fetch error:", profileError);
      return { user, isAdmin: false, name: null };
    }

    return {
      user,
      isAdmin: Number(profile?.role) === 1,
      name: profile?.full_name || null,
    };
  }

  async function refreshAccountMenu() {
    const { user, isAdmin, name } = await getCurrentUserWithRole();

    if (!user) {
      renderGuest();
      return;
    }

    renderUser(user, isAdmin, name);
  }

  btn.addEventListener("click", async (e) => {
    e.stopPropagation();

    if (wrap.classList.contains("open")) {
      closeMenu();
      return;
    }

    await refreshAccountMenu();
    openMenu();
  });

  document.addEventListener("click", (e) => {
    if (!wrap.contains(e.target)) {
      closeMenu();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeMenu();
    }
  });

  if (pop) {
    pop.addEventListener("click", (e) => e.stopPropagation());
  }

  await refreshAccountMenu();
});
