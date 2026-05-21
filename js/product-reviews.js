// BlazeWear product reviews — saves reviews in Supabase table product_reviews
(function () {
  document.addEventListener("DOMContentLoaded", async function () {
    const supabase = window.sb || window.supabaseClient;
    const params = new URLSearchParams(window.location.search);
    const productId = params.get("id");
    const main = document.querySelector(".product-main");

    if (!supabase || !productId || !main) return;

    function escapeHtml(value) {
      return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\"/g, "&quot;")
        .replace(/'/g, "&#39;");
    }

    function formatDate(value) {
      if (!value) return "—";
      return new Date(value).toLocaleString("bg-BG");
    }

    function reviewStarsHtml(value) {
      const rating = Math.max(0, Math.min(5, Number(value || 0)));
      let html = `<div class="review-stars-display" aria-label="Оценка ${rating} от 5">`;
      for (let i = 1; i <= 5; i++) {
        const fill = rating >= i ? 100 : rating >= i - 0.5 ? 50 : 0;
        html += `<span class="review-star" style="--fill:${fill}%">★</span>`;
      }
      html += `<strong>${rating.toFixed(rating % 1 ? 1 : 0)}/5</strong></div>`;
      return html;
    }

    const section = document.createElement("section");
    section.className = "product-reviews-section";
    section.innerHTML = `
      <h2>Отзиви за продукта</h2>

      <div class="product-review-form">
        <label>Оценка</label>
        <input id="productReviewRating" type="hidden" value="5">
        <div class="bw-star-rating" id="productStarRating" aria-label="Изберете оценка от 0.5 до 5">
          ${[1,2,3,4,5].map(i => `
            <span class="bw-star-wrap" style="--fill:100%">
              <button type="button" class="bw-star-zone bw-star-left" data-value="${i - 0.5}" aria-label="${i - 0.5} звезди"></button>
              <button type="button" class="bw-star-zone bw-star-right" data-value="${i}" aria-label="${i} звезди"></button>
              <span class="bw-star-icon">★</span>
            </span>
          `).join("")}
          <span class="bw-rating-value" id="productRatingValue">5/5</span>
        </div>

        <label for="productReviewContent">Вашият отзив</label>
        <textarea id="productReviewContent" class="product-review-input" rows="4" placeholder="Напишете мнение за този продукт..."></textarea>

        <button id="productReviewSubmit" class="product-review-btn" type="button">Добави ревю</button>
        <div id="productReviewMsg" class="product-review-msg" style="display:none;"></div>
      </div>

      <div id="productReviewsList" class="product-reviews-list">
        <p class="empty-note">Зареждане...</p>
      </div>
    `;

    const reco = main.querySelector(".product-reco");
    if (reco) reco.insertAdjacentElement("afterend", section);
    else main.appendChild(section);

    const ratingEl = section.querySelector("#productReviewRating");
    const ratingValueEl = section.querySelector("#productRatingValue");
    const starWraps = Array.from(section.querySelectorAll(".bw-star-wrap"));
    const contentEl = section.querySelector("#productReviewContent");
    const msgEl = section.querySelector("#productReviewMsg");
    const listEl = section.querySelector("#productReviewsList");
    const btn = section.querySelector("#productReviewSubmit");

    function setRating(value) {
      const rating = Math.max(0.5, Math.min(5, Number(value || 5)));
      ratingEl.value = String(rating);
      ratingValueEl.textContent = `${rating.toFixed(rating % 1 ? 1 : 0)}/5`;
      starWraps.forEach((star, idx) => {
        const n = idx + 1;
        const fill = rating >= n ? 100 : rating >= n - 0.5 ? 50 : 0;
        star.style.setProperty("--fill", `${fill}%`);
      });
    }

    section.querySelectorAll(".bw-star-zone").forEach(zone => {
      zone.addEventListener("click", () => setRating(zone.dataset.value));
    });

    function showMsg(text, ok) {
      msgEl.textContent = text;
      msgEl.style.display = "block";
      msgEl.style.color = ok ? "var(--accent, #ff5a1f)" : "#ff7b7b";
      clearTimeout(showMsg._t);
      showMsg._t = setTimeout(() => msgEl.style.display = "none", 4000);
    }

    async function loadReviews() {
  const { data, error } = await supabase
    .from("product_reviews")
    .select("id, rating, content, review, created_at, user_id")
    .eq("product_id", productId)
    .order("created_at", { ascending: false });

  if (error) {
    listEl.innerHTML = `<p class="empty-note">Грешка при зареждане на ревютата: ${escapeHtml(error.message)}</p>`;
    return;
  }

  if (!data || !data.length) {
    listEl.innerHTML = `<p class="empty-note">Все още няма отзиви за този продукт.</p>`;
    return;
  }

  const userIds = [...new Set(data.map(r => r.user_id).filter(Boolean))];

  const { data: profilesData } = await supabase
    .from("profiles")
    .select("id, full_name")
    .in("id", userIds);

  const profilesMap = {};
  (profilesData || []).forEach(p => {
    profilesMap[p.id] = p.full_name || "BlazeWear User";
  });

  listEl.innerHTML = data.map(review => {
    const username = profilesMap[review.user_id] || "BlazeWear User";

    return `
      <article class="product-review-card">
        <div class="product-review-head">
          <strong class="product-review-user">${escapeHtml(username)}</strong>
        </div>

        ${reviewStarsHtml(review.rating)}

        <p>${escapeHtml(review.content || review.review)}</p>

        <small>${formatDate(review.created_at)}</small>
      </article>
    `;
  }).join("");
}

    btn.addEventListener("click", async function () {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        window.location.href = "login.html";
        return;
      }

      const content = contentEl.value.trim();
      const rating = Number(ratingEl.value || 5);

      if (!content) {
        showMsg("Моля, напишете отзив.", false);
        return;
      }

      const { error } = await supabase
  .from("product_reviews")
  .upsert({
    user_id: user.id,
    product_id: productId,
    rating,
    content,
    review: content
   }, {
    onConflict: "user_id,product_id"
  });

      if (error) {
        showMsg("Грешка: " + error.message, false);
        return;
      }

      contentEl.value = "";
      setRating(5);
      showMsg("✅ Ревюто е запазено.", true);
      loadReviews();
    });

    setRating(5);
    loadReviews();
  });
})();
