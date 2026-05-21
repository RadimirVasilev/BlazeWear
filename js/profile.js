// ============================================================
//  profile.js — BlazeWear User Profile Page
//  Requires: window.sb (from supabaseClient.js)
// ============================================================

document.addEventListener("DOMContentLoaded", async () => {
  const supabase = window.sb || window.supabaseClient;

  if (!supabase) {
    console.error("profile.js: window.sb not found");
    return;
  }

  const {
    data: { user },
    error: authErr
  } = await supabase.auth.getUser();

  if (authErr || !user) {
    location.href = "login.html";
    return;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name, phone, address")
    .eq("id", user.id)
    .single();

  const isAdmin = Number(profile?.role) === 1;

  const adminNavItem = document.getElementById("adminNavItem");
  if (adminNavItem) {
    adminNavItem.classList.toggle("is-hidden", !isAdmin);
  }

  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      await supabase.auth.signOut();
      location.href = "index.html";
    });
  }

  const profileContent = document.getElementById("profileView");
  const asideLinks = document.querySelectorAll(".aside-link[data-view]");

  asideLinks.forEach(link => {
    link.addEventListener("click", () => {
      asideLinks.forEach(l => l.classList.remove("is-active"));
      link.classList.add("is-active");
      renderView(link.dataset.view);
    });
  });

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatPrice(value) {
    return `€${Number(value || 0).toFixed(2)}`;
  }

  function formatDate(value) {
    if (!value) return "—";
    return new Date(value).toLocaleString("bg-BG");
  }

  const PROFILE_FALLBACK_IMAGE = "https://dummyimage.com/600x420/111/fff&text=No+Image";

  function getProductImage(product) {
    const img = String(product?.image_url || product?.img || "").trim();
    return img || PROFILE_FALLBACK_IMAGE;
  }

  function openProfileImageLightbox(src) {
    const lightbox = document.getElementById("profileImageLightbox");
    const img = document.getElementById("profileLightboxImg");

    if (!lightbox || !img) return;

    img.src = src || PROFILE_FALLBACK_IMAGE;
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeProfileImageLightbox() {
    const lightbox = document.getElementById("profileImageLightbox");
    const img = document.getElementById("profileLightboxImg");

    if (!lightbox) return;

    lightbox.setAttribute("aria-hidden", "true");
    if (img) img.src = "";
    document.body.style.overflow = "";
  }

  function bindProfileLightboxEvents() {
    const lightbox = document.getElementById("profileImageLightbox");
    const closeBtn = document.getElementById("profileLightboxClose");

    closeBtn?.addEventListener("click", closeProfileImageLightbox);

    lightbox?.addEventListener("click", (e) => {
      if (
        e.target === lightbox ||
        e.target?.dataset?.profileLightboxClose === "true"
      ) {
        closeProfileImageLightbox();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeProfileImageLightbox();
    });
  }


  function maskCardNumber(value) {
    const digits = String(value || "").replace(/\D/g, "");
    return digits.slice(-4);
  }

  function renderView(view) {
    if (!profileContent) return;

    switch (view) {
      case "profile":
        renderProfile();
        break;
      case "orders":
        renderOrders();
        break;
      case "reviews":
        renderReviews();
        break;
      case "coupons":
        renderCoupons();
        break;
      case "addresses":
        renderAddresses();
        break;
      case "payments":
        renderPayments();
        break;
      case "security":
        renderSecurity();
        break;
      default:
        renderProfile();
    }
  }

  function renderProfile() {
    profileContent.innerHTML = `
      <div class="profile-section">
        <h2 class="section-title">Моят профил</h2>

        <div class="profile-info-grid">
          <div class="info-field">
            <label>Email</label>
            <div class="info-value">${escapeHtml(user.email || "—")}</div>
          </div>

          <div class="info-field">
            <label>Пълно име</label>
            <input class="bw-input" id="fieldName" type="text"
              value="${escapeHtml(profile?.full_name || "")}" placeholder="Въведи пълно име">
          </div>

          <div class="info-field">
            <label>Телефон</label>
            <input class="bw-input" id="fieldPhone" type="tel"
              value="${escapeHtml(profile?.phone || "")}" placeholder="+359 8X XXX XXXX">
          </div>
        </div>

        <div id="profileMsg" class="profile-msg" style="display:none"></div>

        <div class="profile-actions">
          <button class="bw-btn" id="btnSaveProfile" type="button">Запази промените</button>
        </div>
      </div>
    `;

    document.getElementById("btnSaveProfile")?.addEventListener("click", saveProfile);
  }

  async function saveProfile() {
    const full_name = document.getElementById("fieldName")?.value.trim() || null;
    const phone = document.getElementById("fieldPhone")?.value.trim() || null;
    const msg = document.getElementById("profileMsg");

    const { error } = await supabase
      .from("profiles")
      .update({ full_name, phone })
      .eq("id", user.id);

    if (error) {
      showMsg(msg, "Грешка при запис: " + error.message, false);
    } else {
      showMsg(msg, "✅ Профилът е обновен.", true);
    }
  }

  async function renderOrders() {
    profileContent.innerHTML = `
      <div class="profile-section">
        <h2 class="section-title">Моите поръчки</h2>
        <div id="ordersContent">
          <p class="empty-note">Зареждане...</p>
        </div>
      </div>
    `;

    const { data, error } = await supabase
      .from("orders")
      .select(`
        id,
        created_at,
        total_price,
        status,
        order_items (
          quantity,
          price,
          product_id,
          size,
          products!order_items_product_id_fkey (
            name,
            image_url
          )
        )
      `)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    const el = document.getElementById("ordersContent");
    if (!el) return;

    if (error) {
      console.error(error);
      el.innerHTML = `<p class="empty-note">Грешка при зареждане на поръчките: ${escapeHtml(error.message)}</p>`;
      return;
    }

    if (!data || data.length === 0) {
      el.innerHTML = `<p class="empty-note">Нямате поръчки все още.</p>`;
      return;
    }

    el.innerHTML = `
      <div class="orders-list">
        ${data.map(order => {
          const items = order.order_items || [];

          return `
            <div class="order-card">
              <div class="order-card-head">
                <div>
                  <h3>Поръчка #${escapeHtml(order.id)}</h3>
                  <p>${formatDate(order.created_at)}</p>
                </div>

                <div>
                  <strong>${formatPrice(order.total_price)}</strong>
                  <span class="status-badge">${escapeHtml(order.status || "pending")}</span>
                </div>
              </div>

              ${
                items.length
                  ? `
                    <div class="profile-order-products">
                      ${items.map(item => {
                        const product = item.products || {};
                        const image = getProductImage(product);
                        const size = item.size || "—";
                        const quantity = Number(item.quantity || 0);
                        const price = Number(item.price || 0);
                        const lineTotal = quantity * price;

                        return `
                          <article class="profile-order-product">
                            <button
                              class="profile-order-image-btn"
                              type="button"
                              data-profile-preview="${escapeHtml(image)}"
                              aria-label="Преглед на снимката"
                            >
                              <img
                                class="profile-order-product-img"
                                src="${escapeHtml(image)}"
                                alt="${escapeHtml(product.name || "Продукт")}"
                              >
                            </button>

                            <div class="profile-order-product-info">
                              <div class="profile-order-product-name">${escapeHtml(product.name || "—")}</div>

                              <div class="profile-order-product-meta">
                                <span><strong>ID:</strong> ${escapeHtml(item.product_id)}</span>
                                <span><strong>Размер:</strong> ${escapeHtml(size)}</span>
                                <span><strong>Количество:</strong> ${escapeHtml(quantity)}</span>
                                <span><strong>Цена:</strong> ${formatPrice(price)}</span>
                              </div>

                              <div class="profile-order-product-total">
                                Общо за продукта: ${formatPrice(lineTotal)}
                              </div>
                            </div>
                          </article>
                        `;
                      }).join("")}
                    </div>
                  `
                  : `<p class="empty-note">Няма записани продукти към тази поръчка.</p>`
              }
            </div>
          `;
        }).join("")}
      </div>
    `;

    document.querySelectorAll("[data-profile-preview]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openProfileImageLightbox(btn.dataset.profilePreview || PROFILE_FALLBACK_IMAGE);
      });
    });
  }

  async function renderReviews() {
    profileContent.innerHTML = `
      <div class="profile-section">
        <h2 class="section-title">Отзиви</h2>

        <div class="info-field">
          <label>Вашият отзив</label>
          <textarea class="bw-input" id="reviewContent" rows="4" placeholder="Напишете мнение за BlazeWear..."></textarea>
        </div>

        <div id="reviewMsg" class="profile-msg" style="display:none"></div>

        <div class="profile-actions">
          <button class="bw-btn" id="btnAddReview" type="button">Добави отзив</button>
        </div>

        <div id="reviewsContent" style="margin-top:22px;">
          <p class="empty-note">Зареждане...</p>
        </div>
      </div>
    `;

    document.getElementById("btnAddReview")?.addEventListener("click", async () => {
      const content = document.getElementById("reviewContent")?.value.trim();
      const msg = document.getElementById("reviewMsg");

      if (!content) {
        showMsg(msg, "Моля, напишете отзив.", false);
        return;
      }

      const { error } = await supabase
        .from("store_reviews")
        .insert({
  user_id: user.id,
  type,
  first4,
  last4,
  card_last4: last4,
  card_holder: holder,
  expiry,
  full_number: digits
});

      if (error) {
        showMsg(msg, "Грешка: " + error.message, false);
        return;
      }

      showMsg(msg, "✅ Отзивът е добавен.", true);
      renderReviews();
    });

    const { data, error } = await supabase
      .from("store_reviews")
      .select("id, content, review, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    const el = document.getElementById("reviewsContent");
    if (!el) return;

    if (error) {
      el.innerHTML = `<p class="empty-note">Грешка при зареждане на отзивите: ${escapeHtml(error.message)}</p>`;
      return;
    }

    if (!data || data.length === 0) {
      el.innerHTML = `<p class="empty-note">Все още нямате оставени отзиви.</p>`;
      return;
    }

    el.innerHTML = `
      <div class="simple-list">
        ${data.map(review => `
          <div class="simple-item">
            <p style="margin:0 0 8px;">${escapeHtml(review.content || review.review)}</p>
            <small>${formatDate(review.created_at)}</small>
            <div style="margin-top:10px;">
              <button class="bw-ghost-btn btnDeleteReview" type="button" data-id="${escapeHtml(review.id)}">
                Изтрий отзива
              </button>
            </div>
          </div>
        `).join("")}
      </div>
    `;

    document.querySelectorAll(".btnDeleteReview").forEach(btn => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.id;

        const { error } = await supabase
          .from("store_reviews")
          .delete()
          .eq("id", id)
          .eq("user_id", user.id);

        if (error) {
          alert("Грешка при изтриване: " + error.message);
          return;
        }

        renderReviews();
      });
    });
  }

  async function renderCoupons() {
    profileContent.innerHTML = `
      <div class="profile-section">
        <h2 class="section-title">Купони и оферти</h2>
        <p class="empty-note" style="margin-bottom:18px;">
          Въведете кода в количката, за да получите отстъпка.
        </p>

        <div id="couponsContent">
          <p class="empty-note">Зареждане...</p>
        </div>
      </div>
    `;

    const { data, error } = await supabase
      .from("coupons")
      .select("id, code, discount_percent, description, active")
      .eq("active", true)
      .order("discount_percent", { ascending: false });

    const el = document.getElementById("couponsContent");
    if (!el) return;

    if (error) {
      el.innerHTML = `<p class="empty-note">Грешка при зареждане на купоните: ${escapeHtml(error.message)}</p>`;
      return;
    }

    if (!data || data.length === 0) {
      el.innerHTML = `<p class="empty-note">Нямате активни купони.</p>`;
      return;
    }

    el.innerHTML = `
      <div class="simple-list">
        ${data.map(coupon => `
          <div class="simple-item">
            <strong>${escapeHtml(coupon.code)}</strong>
            <p style="margin:8px 0 0;">
              Отстъпка: <strong>${escapeHtml(coupon.discount_percent)}%</strong>
            </p>
            ${coupon.description ? `<p style="margin:8px 0 0;">${escapeHtml(coupon.description)}</p>` : ""}
            <small>Статус: Активен</small>
          </div>
        `).join("")}
      </div>
    `;
  }

  function renderAddresses() {
    profileContent.innerHTML = `
      <div class="profile-section">
        <h2 class="section-title">Адреси за доставка</h2>

        <div class="info-field">
          <label>Адрес</label>
          <input class="bw-input" id="fieldAddress" type="text"
            value="${escapeHtml(profile?.address || "")}" placeholder="ул. Примерна 1, гр. София">
        </div>

        <div id="addrMsg" class="profile-msg" style="display:none"></div>

        <div class="profile-actions">
          <button class="bw-btn" id="btnSaveAddress" type="button">Запази адреса</button>
        </div>
      </div>
    `;

    document.getElementById("btnSaveAddress")?.addEventListener("click", async () => {
      const address = document.getElementById("fieldAddress")?.value.trim() || null;
      const msg = document.getElementById("addrMsg");

      const { error } = await supabase
        .from("profiles")
        .update({ address })
        .eq("id", user.id);

      if (error) {
        showMsg(msg, "Грешка: " + error.message, false);
      } else {
        profile.address = address;
        showMsg(msg, "✅ Адресът е запазен.", true);
      }
    });
  }

  async function renderPayments() {
    profileContent.innerHTML = `
      <div class="profile-section payments-section">
        <h2 class="section-title">Начини на плащане</h2>

        <p class="empty-note" style="margin-bottom:18px;">
          Това е тестова функционалност. Не се взимат реални пари и не се запазва целият номер на картата. CVV/CVC кодът се използва само за проверка и не се записва.
        </p>

        <h3 class="payment-subtitle">Запази нов метод</h3>

        <div class="profile-info-grid payment-form-grid">
          <div class="info-field">
            <label>Име на картата</label>
            <input class="bw-input" id="cardHolder" type="text" autocomplete="cc-name"
              placeholder="Напр. Лична карта">
          </div>

          <div class="info-field">
            <label>Номер на картата</label>
            <input class="bw-input" id="cardNumber" type="text" inputmode="numeric" autocomplete="cc-number" maxlength="19"
              placeholder="1234 5678 9012 3456">
          </div>

          <div class="info-field">
            <label>Срок на валидност</label>
            <input class="bw-input" id="cardExpiry" type="text" inputmode="numeric" autocomplete="cc-exp" maxlength="5"
              placeholder="MM/YY">
          </div>

          <div class="info-field">
            <label>CVV / CVC код за сигурност</label>
            <input class="bw-input" id="cardCvv" type="password" inputmode="numeric" autocomplete="cc-csc" maxlength="4"
              placeholder="123">
          </div>
        </div>

        <div id="paymentMsg" class="profile-msg" style="display:none"></div>

        <div class="profile-actions">
          <button class="bw-btn" id="btnSavePayment" type="button">🔒 Запази метода</button>
        </div>

        <div class="payment-divider"></div>
        <h3 class="payment-subtitle">Запазени методи</h3>

        <div id="paymentsContent" style="margin-top:16px;">
          <p class="empty-note">Зареждане...</p>
        </div>

        <p class="payment-safe-note">🔐 Вашите данни са защитени. Запазват се само име на картата, тип, първите 4 и последните 4 цифри.</p>
      </div>
    `;

    const numberInput = document.getElementById("cardNumber");
    const expiryInput = document.getElementById("cardExpiry");
    const cvvInput = document.getElementById("cardCvv");

    numberInput?.addEventListener("input", () => {
      const digits = numberInput.value.replace(/\D/g, "").slice(0, 16);
      numberInput.value = digits.replace(/(.{4})/g, "$1 ").trim();
    });

    expiryInput?.addEventListener("input", () => {
      const digits = expiryInput.value.replace(/\D/g, "").slice(0, 4);
      expiryInput.value = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
    });

    cvvInput?.addEventListener("input", () => {
      cvvInput.value = cvvInput.value.replace(/\D/g, "").slice(0, 4);
    });

    document.getElementById("btnSavePayment")?.addEventListener("click", async () => {
      const type = detectCardType(document.getElementById("cardNumber")?.value || "");
      const holder = document.getElementById("cardHolder")?.value.trim() || "Моя карта";
      const number = document.getElementById("cardNumber")?.value || "";
      const expiry = document.getElementById("cardExpiry")?.value.trim() || "";
      const cvv = document.getElementById("cardCvv")?.value || "";
      const digits = number.replace(/\D/g, "");
      const first4 = digits.slice(0, 4);
      const last4 = digits.slice(-4);
      const msg = document.getElementById("paymentMsg");

      if (digits.length < 12 || last4.length !== 4) {
        showMsg(msg, "Въведете валиден номер на карта.", false);
        return;
      }

      if (!/^\d{2}\/\d{2}$/.test(expiry)) {
        showMsg(msg, "Въведете валиден срок във формат MM/YY.", false);
        return;
      }

      if (!/^\d{3,4}$/.test(cvv)) {
        showMsg(msg, "Въведете валиден CVV/CVC код.", false);
        return;
      }

      const { error } = await supabase
        .from("payment_methods")
        .insert({
          user_id: user.id,
          type,
          first4,
          last4,
          card_last4: last4,
          card_holder: holder,
          expiry
        });

      if (error) {
        showMsg(msg, "Грешка: " + error.message, false);
        return;
      }

      showMsg(msg, "✅ Методът е запазен.", true);
      renderPayments();
    });

    const { data, error } = await supabase
      .from("payment_methods")
      .select("id, type, first4, last4, card_last4, card_holder, expiry, full_number, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    const el = document.getElementById("paymentsContent");
    if (!el) return;

    if (error) {
      el.innerHTML = `<p class="empty-note">Грешка при зареждане на методите: ${escapeHtml(error.message)}</p>`;
      return;
    }

    if (!data || data.length === 0) {
      el.innerHTML = `<p class="empty-note">Няма запазени методи на плащане.</p>`;
      return;
    }

    el.innerHTML = `
      <div class="payment-cards-grid">
        ${data.map(card => {
          const type = String(card.type || "visa").toUpperCase();
          const first4 = String(card.first4 || "****").slice(0, 4).padEnd(4, "*");
          const last4 = String(card.last4 || card.card_last4 || "****").slice(-4).padStart(4, "*");
          const holder = card.card_holder || "Моя карта";
          const expiry = card.expiry || "--/--";
          return `
            <article class="bw-bank-card">
              <div class="bw-card-top">
                <strong class="bw-card-brand">${escapeHtml(type)}</strong>
                <button class="bw-card-delete btnDeletePayment" type="button" data-id="${escapeHtml(card.id)}" aria-label="Премахни метода">🗑</button>
              </div>
              <div class="bw-card-chip" aria-hidden="true"></div>
              <div class="bw-card-number">${escapeHtml(first4)} **** **** ${escapeHtml(last4)}</div>
              <div class="bw-card-bottom">
                <div>
                  <span>ВАЛИДНА ДО</span>
                  <strong>${escapeHtml(expiry)}</strong>
                </div>
                <div>
                  <span>ИМЕ НА КАРТАТА</span>
                  <strong>${escapeHtml(holder)}</strong>
                </div>
              </div>
              <div class="bw-card-flame" aria-hidden="true">🔥</div>
            </article>
          `;
        }).join("")}
      </div>
    `;

    document.querySelectorAll(".btnDeletePayment").forEach(btn => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.id;

        const { error } = await supabase
          .from("payment_methods")
          .delete()
          .eq("id", id)
          .eq("user_id", user.id);

        if (error) {
          alert("Грешка при изтриване: " + error.message);
          return;
        }

        renderPayments();
      });
    });
  }

  function detectCardType(number) {
    const digits = String(number || "").replace(/\D/g, "");
    if (/^5[1-5]/.test(digits)) return "mastercard";
    if (/^3[47]/.test(digits)) return "amex";
    return "visa";
  }

  function renderSecurity() {
    profileContent.innerHTML = `
      <div class="profile-section">
        <h2 class="section-title">Сигурност</h2>

        <div class="info-field">
          <label>Нова парола</label>
          <input class="bw-input" id="fieldNewPass" type="password" placeholder="Нова парола, минимум 6 символа">
        </div>

        <div class="info-field">
          <label>Потвърди паролата</label>
          <input class="bw-input" id="fieldConfirmPass" type="password" placeholder="Повтори паролата">
        </div>

        <div id="secMsg" class="profile-msg" style="display:none"></div>

        <div class="profile-actions">
          <button class="bw-btn" id="btnChangePass" type="button">Смени паролата</button>
        </div>
      </div>
    `;

    document.getElementById("btnChangePass")?.addEventListener("click", async () => {
      const pass1 = document.getElementById("fieldNewPass")?.value || "";
      const pass2 = document.getElementById("fieldConfirmPass")?.value || "";
      const msg = document.getElementById("secMsg");

      if (pass1.length < 6) {
        showMsg(msg, "Паролата трябва да е поне 6 символа.", false);
        return;
      }

      if (pass1 !== pass2) {
        showMsg(msg, "Паролите не съвпадат.", false);
        return;
      }

      const { error } = await supabase.auth.updateUser({ password: pass1 });

      if (error) {
        showMsg(msg, "Грешка: " + error.message, false);
      } else {
        showMsg(msg, "✅ Паролата е сменена.", true);
      }
    });
  }

  function renderSimple(title, emptyText) {
    profileContent.innerHTML = `
      <div class="profile-section">
        <h2 class="section-title">${escapeHtml(title)}</h2>
        <p class="empty-note">${escapeHtml(emptyText)}</p>
      </div>
    `;
  }

  function showMsg(el, text, ok) {
    if (!el) return;

    el.textContent = text;
    el.style.display = "block";
    el.style.color = ok ? "var(--accent, #ff5a1f)" : "#e05";

    clearTimeout(el._t);
    el._t = setTimeout(() => {
      el.style.display = "none";
    }, 4000);
  }

  bindProfileLightboxEvents();
  renderView("profile");
});