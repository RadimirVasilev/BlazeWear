// ============================================================
//  script.js — nav dropdowns (desktop hover / mobile touch)
//  Без Supabase логика — тя е изцяло в auth.js
// ============================================================

document.addEventListener("DOMContentLoaded", () => {
  const dropdownLinks = document.querySelectorAll(".has-dropdown > a");

  const isTouch =
    window.matchMedia("(hover: none)").matches ||
    window.matchMedia("(pointer: coarse)").matches ||
    navigator.maxTouchPoints > 0;

  dropdownLinks.forEach((link) => {
    link.addEventListener("click", (e) => {
      if (!isTouch) return; // desktop — let the browser navigate normally

      const li = link.parentElement;
      if (!li.classList.contains("open")) {
        e.preventDefault();

        // Close other open dropdowns
        document.querySelectorAll(".has-dropdown.open").forEach((other) => {
          if (other !== li) other.classList.remove("open");
        });

        li.classList.add("open");
      }
      // Second tap on already-open item → navigate normally
    });
  });

  // Close on outside click
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".has-dropdown")) {
      document.querySelectorAll(".has-dropdown.open").forEach((li) => li.classList.remove("open"));
    }
  });

  // Close with ESC
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      document.querySelectorAll(".has-dropdown.open").forEach((li) => li.classList.remove("open"));
    }
  });
});


// ============================================================
//  Site search — работи на всички страници с общия header
// ============================================================
// ============================================================
//  Site search — Supabase products search
// ============================================================
document.addEventListener("DOMContentLoaded", () => {
  const supabase = window.sb || window.supabaseClient;
  const SEARCH_LIMIT = 8;

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function normalize(value) {
    return String(value || "")
      .toLowerCase()
      .replace(/[ъ]/g, "а")
      .trim();
  }

  function formatPrice(price) {
    return `€${Number(price || 0).toFixed(2)}`;
  }

  function getProductPage(product) {
    const audience = normalize(product.audience || product.category || "");

    if (audience.includes("kids") || audience.includes("деца")) return "productKids.html";
    if (audience.includes("women") || audience.includes("жени")) return "productWoman.html";
    if (audience.includes("men") || audience.includes("мъже")) return "productMen.html";

    return "productAll.html";
  }

  function getProductUrl(product) {
    return `${getProductPage(product)}?id=${encodeURIComponent(product.id)}`;
  }

  async function searchProducts(query) {
    if (!supabase || !query.trim()) return [];

    const q = query.trim();

    const { data, error } = await supabase
      .from("products")
      .select("id, name, price, image_url, audience, category, product_type, main_category, subcategory")
      .ilike("name", `%${q}%`)
      .limit(SEARCH_LIMIT);

    if (error) {
      console.error("Search error:", error);
      return [];
    }

    return data || [];
  }

  function renderResults(resultsEl, products, query) {
    if (!query) {
      resultsEl.innerHTML = "";
      resultsEl.classList.remove("has-results");
      return;
    }

    resultsEl.classList.add("has-results");

    if (!products.length) {
      resultsEl.innerHTML = `
        <div class="search-state">
          Няма намерени продукти за "${escapeHtml(query)}".
        </div>
      `;
      return;
    }

    resultsEl.innerHTML = products.map(product => {
      const image = product.image_url || "https://i.postimg.cc/QthCGNqV/logo.png";

      return `
        <a class="search-result-item" href="${getProductUrl(product)}">
          <img 
            class="search-result-thumb" 
            src="${escapeHtml(image)}" 
            alt="${escapeHtml(product.name || "Продукт")}"
          >

          <span class="search-result-info">
            <span class="search-result-title">
              ${escapeHtml(product.name || "Продукт")}
            </span>

            <span class="search-result-meta">
              ${escapeHtml(product.audience || product.category || "BlazeWear")}
            </span>
          </span>

          <span class="search-result-price">
            ${formatPrice(product.price)}
          </span>
        </a>
      `;
    }).join("");
  }

  document.querySelectorAll("[data-site-search]").forEach(searchBox => {
    const toggle = searchBox.querySelector(".search-toggle");
    const input = searchBox.querySelector(".search-input");
    const form = searchBox.querySelector(".search-form");
    const resultsEl = searchBox.querySelector(".search-results");

    let timer = null;

    toggle?.addEventListener("click", () => {
      searchBox.classList.toggle("is-open");
      input?.focus();
    });

    input?.addEventListener("input", () => {
      clearTimeout(timer);

      timer = setTimeout(async () => {
        const query = input.value.trim();

        if (!query) {
          renderResults(resultsEl, [], "");
          return;
        }

        resultsEl.classList.add("has-results");
        resultsEl.innerHTML = `<div class="search-state">Търсене...</div>`;

        const products = await searchProducts(query);
        renderResults(resultsEl, products, query);
      }, 250);
    });

    form?.addEventListener("submit", async (e) => {
      e.preventDefault();

      const query = input.value.trim();
      if (!query) return;

      const products = await searchProducts(query);

      if (products.length) {
        window.location.href = getProductUrl(products[0]);
      } else {
        resultsEl.classList.add("has-results");
        resultsEl.innerHTML = `
          <div class="search-state">
            Няма намерени продукти за "${escapeHtml(query)}".
          </div>
        `;
      }
    });

    document.addEventListener("click", (e) => {
      if (!searchBox.contains(e.target)) {
        searchBox.classList.remove("is-open");
      }
    });
  });
});
