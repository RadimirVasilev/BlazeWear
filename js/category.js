document.addEventListener("DOMContentLoaded", async () => {
  const supabase = window.sb || window.supabaseClient;

  const gender = (document.body.dataset.gender || "all").toLowerCase();
  const params = new URLSearchParams(location.search);
  const cat = (params.get("cat") || "").toLowerCase();
  const searchTerm = (params.get("search") || "").trim();

  const grid = document.getElementById("categoryGrid");
  const catTitle = document.getElementById("catTitle");
  const catSub = document.getElementById("catSub");
  const catSectionTitle = document.getElementById("catSectionTitle");
  const catSectionDesc = document.getElementById("catSectionDesc");

  if (!grid) return;

  if (!supabase) {
    grid.innerHTML = `<p class="cat-empty">Грешка: Supabase не е зареден.</p>`;
    document.body.classList.remove("cat-loading");
    return;
  }

  const CAT_LABELS = {
    clothes: "Дрехи",
    tshirts: "Тениски",
    sweatshirts: "Блузи & Суитшърти",
    hoodies: "Блузи & Суитшърти",
    shirts: "Ризи",
    jackets: "Якета & Палта",
    coats: "Палта",
    jacketscoats: "Якета & Палта",
    jeans: "Дънки",
    pants: "Панталони",
    trousers: "Панталони",
    skirts: "Поли",

    shoes: "Обувки",
    lifestylesneakers: "Lifestyle",
    lifestyle: "Lifestyle",
    runningsneakers: "Running",
    running: "Running",
    everydayboots: "Ежедневни",
    everyday: "Ежедневни",
    treckingboots: "Трекинг",
    trekking: "Трекинг",
    premiumshoes: "Premium модели",
    premium: "Premium модели",
    outdoorshoes: "Outdoor",
    outdoor: "Outdoor",

    accessories: "Аксесоари",
    hats: "Шапки",
    streethat: "Шапки",
    backpacks: "Раници",
    streetbackpacks: "Раници",
    bags: "Чанти",
    streetbags: "Чанти",
    belts: "Колани",
    scarves: "Шалове",
    winterscarves: "Шалове",
    gloves: "Ръкавици",
    wintergloves: "Ръкавици",
    hoodscaps: "Шапки & качулки",
    winterhatsandhoods: "Шапки & качулки",
    allaccessories: "Всички аксесоари",

    new: "Нови",
    sale: "Разпродажба",
    sport: "Спорт",
    bestsellers: "Най-продавани",
    streetwear: "Streetwear",
  };

  const norm = (s) => String(s || "").trim().toLowerCase();

  const searchNorm = (s) =>
    String(s || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();

  const escapeHtml = (value) =>
    String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const keyify = (s) =>
    norm(s)
      .replace(/&/g, "and")
      .replace(/[^a-z0-9а-я]+/gi, "")
      .replace(/^tshirts?$/, "tshirts")
      .replace(/^trousers$/, "pants")
      .replace(/^jacketscoats$/, "jacketscoats")
      .replace(/^hoodscaps$/, "hoodscaps")
      .replace(/^allaccessories$/, "allaccessories");

  const getProductPage = (g) => {
    if (g === "men") return "productMen.html";
    if (g === "women") return "productWoman.html";
    if (g === "kids") return "productKids.html";
    return "productMen.html";
  };

  function getCardClassSet() {
    if (document.querySelector(".men-products-grid") || document.body.dataset.gender === "men") {
      return {
        card: "men-product-card",
        thumb: "men-product-thumb",
        meta: "men-product-meta",
        name: "men-product-name",
        price: "men-product-price",
        empty: "men-section-empty-box"
      };
    }
    else if (document.querySelector(".women-products-grid") || document.body.dataset.gender === "women") {
      return {
        card: "women-product-card",
        thumb: "women-product-thumb",
        meta: "women-product-meta",
        name: "women-product-name",
        price: "women-product-price",
        empty: "women-section-empty-box"
      };
    }
    else if (document.querySelector(".kids-products-grid") || document.body.dataset.gender === "kids") {
      return {
        card: "kids-product-card",
        thumb: "kids-product-thumb",
        meta: "kids-product-meta",
        name: "kids-product-name",
        price: "kids-product-price",
        empty: "kids-section-empty-box"
      };
    }
return {
      card: "all-product-card",
      thumb: "all-product-thumb",
      meta: "all-product-meta",
      name: "all-product-name",
      price: "all-product-price",
      empty: "cat-empty"
    };
  }

  const CATEGORY_ALIASES = {
    tshirts: ["tshirt", "tshirts"],
    sweatshirts: ["sweatshirt", "sweatshirts", "hoodie", "hoodies"],
    hoodies: ["hoodie", "hoodies", "sweatshirt", "sweatshirts"],
    shirts: ["shirt", "shirts"],
    jackets: ["jacket", "jackets", "coat", "coats", "jacketscoats"],
    coats: ["coat", "coats", "jacket", "jackets", "jacketscoats"],
    pants: ["pants", "trousers"],
    trousers: ["pants", "trousers"],
    skirts: ["skirt", "skirts"],

    lifestylesneakers: ["lifestyle", "lifestylesneakers"],
    runningsneakers: ["running", "runningsneakers"],
    everydayboots: ["everyday", "everydayboots"],
    treckingboots: ["trekking", "treckingboots"],
    premiumshoes: ["premium", "premiumshoes"],
    outdoorshoes: ["outdoor", "outdoorshoes"],

    hats: ["hat", "hats", "cap", "caps", "beanie", "streethat"],
    streethat: ["hat", "hats", "cap", "caps", "beanie", "streethat"],

    backpacks: ["backpack", "backpacks", "streetbackpacks"],
    streetbackpacks: ["backpack", "backpacks", "streetbackpacks"],

    bags: ["bag", "bags", "streetbags"],
    streetbags: ["bag", "bags", "streetbags"],

    belts: ["belt", "belts"],
    scarves: ["scarf", "scarves", "winterscarves"],
    winterscarves: ["scarf", "scarves", "winterscarves"],
    gloves: ["glove", "gloves", "wintergloves"],
    wintergloves: ["glove", "gloves", "wintergloves"],

    hoodscaps: ["hoodscaps", "hoodscap", "hoodscaps", "hoodscaps", "hoodscaps", "hoodscaps", "hood_caps", "hoodscaps", "hoods_caps", "winterhatsandhoods"],
    winterhatsandhoods: ["hoodscaps", "hoods_caps", "winterhatsandhoods"],

    allaccessories: [
      "accessories",
      "hat", "hats", "cap", "caps", "beanie",
      "scarf", "scarves",
      "glove", "gloves",
      "backpack", "backpacks",
      "bag", "bags",
      "belt", "belts",
      "hoodscaps", "hoods_caps",
      "allaccessories", "all_accessories"
    ],

    new: ["new"],
    sale: ["sale"],
    sport: ["sport"],
    accessories: [
      "accessories",
      "hat", "hats", "cap", "caps", "beanie",
      "backpack", "backpacks",
      "bag", "bags",
      "belt", "belts",
      "scarf", "scarves",
      "glove", "gloves",
      "hoodscaps", "hoods_caps",
      "allaccessories", "all_accessories"
    ],
  };

  const COMPOSITES = {
    clothes: new Set([
      "tshirt", "tshirts",
      "shirt", "shirts",
      "sweatshirt", "sweatshirts",
      "hoodie", "hoodies",
      "jacket", "jackets",
      "coat", "coats",
      "jacketscoats",
      "jeans",
      "pants", "trousers",
      "skirt", "skirts",
      "clothes",
      "apex"
    ]),
    shoes: new Set([
      "shoes", "shoe",
      "boots", "boot",
      "lifestylesneakers", "lifestyle",
      "runningsneakers", "running",
      "everydayboots", "everyday",
      "treckingboots", "trekking",
      "premiumshoes", "premium",
      "outdoorshoes", "outdoor"
    ]),
    accessories: new Set([
      "accessories",
      "hat", "hats", "cap", "caps", "beanie", "streethat",
      "backpack", "backpacks", "streetbackpacks",
      "bag", "bags", "streetbags",
      "belt", "belts",
      "scarf", "scarves", "winterscarves",
      "glove", "gloves", "wintergloves",
      "hoodscaps", "hoods_caps", "winterhatsandhoods",
      "allaccessories", "all_accessories"
    ]),
  };

  function productMatchesSearch(row, term) {
    const q = searchNorm(term);
    if (!q) return true;

    const searchable = searchNorm([
      row.name,
      row.description,
      row.category,
      row.audience,
      row.product_type,
      row.main_category,
      row.subcategory,
    ].join(" "));

    return q.split(/\s+/).filter(Boolean).every((part) => searchable.includes(part));
  }

  function categoryMatchesProduct(row, wanted) {
    if (!wanted) return true;

    const values = [
      row.category,
      row.audience,
      row.product_type,
      row.subcategory,
      row.main_category,
    ]
      .map(keyify)
      .filter(Boolean);

    if (COMPOSITES[wanted]) {
      return values.some((v) => COMPOSITES[wanted].has(v));
    }

    if (CATEGORY_ALIASES[wanted]) {
      return values.some((v) => CATEGORY_ALIASES[wanted].includes(v));
    }

    return values.includes(wanted);
  }


  function parseStockObject(value) {
    if (!value) return null;
    if (typeof value === "object") return value;
    if (typeof value === "string") {
      try {
        const parsed = JSON.parse(value);
        return parsed && typeof parsed === "object" ? parsed : null;
      } catch (_) {
        return null;
      }
    }
    return null;
  }

  function getProductTotalStock(product) {
    const objectColumns = ["size_stock", "stock_by_size", "sizes_stock", "sizes", "sizeStock"];
    for (const col of objectColumns) {
      const obj = parseStockObject(product?.[col]);
      if (obj) {
        return Object.values(obj).reduce((sum, value) => sum + Math.max(0, Number(value) || 0), 0);
      }
    }

    const sizeColumns = Object.keys(product || {}).filter((key) => /^(stock_|qty_|quantity_|size_)/i.test(key) || /_stock$/i.test(key));
    if (sizeColumns.length) {
      return sizeColumns.reduce((sum, key) => sum + Math.max(0, Number(product[key]) || 0), 0);
    }

    return Number(product?.stock || 0);
  }

  function renderProducts(rows) {
    const cls = getCardClassSet();

    if (!rows.length) {
      grid.innerHTML = `<p class="cat-empty">Няма продукти.</p>`;
      return;
    }

    grid.innerHTML = rows.map((p) => {
      const productGender = norm(p.audience || gender);
      const page = getProductPage(productGender);
      const id = p.id;
      const name = escapeHtml(p.name || "Продукт");
      const price = Number(p.price || 0).toFixed(2);
      const img = p.image_url || "https://via.placeholder.com/600x800?text=No+Image";
      const isOutOfStock = getProductTotalStock(p) <= 0;

      return `
        <article class="${cls.card} ${isOutOfStock ? "product-card-out-of-stock" : ""}">
          <a href="${page}?id=${encodeURIComponent(id)}" class="${cls.thumb}">
            <img src="${img}" alt="${name}" loading="lazy">
          </a>
          <div class="${cls.meta}">
            <h3 class="${cls.name}">${name}</h3>
            <div class="${cls.price}">€${price}</div>
            ${isOutOfStock ? `<span class="product-stock-badge">Няма наличност</span>` : ""}
          </div>
        </article>
      `;
    }).join("");
  }

  try {
    const label = searchTerm
      ? `Търсене: ${searchTerm}`
      : (CAT_LABELS[keyify(cat)] || (cat ? cat : "Всички продукти"));

    if (catTitle) catTitle.textContent = label;
    if (catSectionTitle) catSectionTitle.textContent = label;
    if (catSub) {
      catSub.textContent = searchTerm
        ? `Резултати за: ${searchTerm}`
        : (cat ? `Избрана категория: ${label}` : "Избери категория от менюто.");
    }
    if (catSectionDesc) catSectionDesc.textContent = "Зареждане...";

    let query = supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });

    if (gender !== "all") {
      query = query.eq("audience", gender);
    }

    const { data, error } = await query;

    if (error) {
      console.error("Supabase error:", error);
      grid.innerHTML = `<p class="cat-empty">Грешка при зареждане на продуктите.</p>`;
      if (catSectionDesc) catSectionDesc.textContent = "Възникна грешка.";
      return;
    }

    let rows = Array.isArray(data) ? data : [];

    const wantedKey = keyify(cat);
    if (cat) {
      rows = rows.filter((row) => categoryMatchesProduct(row, wantedKey));
    }

    if (searchTerm) {
      rows = rows.filter((row) => productMatchesSearch(row, searchTerm));
    }

    if (catSectionDesc) {
      catSectionDesc.textContent = rows.length
        ? `Намерени продукти: ${rows.length}`
        : (searchTerm ? "Няма продукти за това търсене." : "Няма продукти за тази категория.");
    }

    renderProducts(rows);
  } catch (err) {
    console.error(err);
    grid.innerHTML = `<p class="cat-empty">Възникна неочаквана грешка.</p>`;
  } finally {
    document.body.classList.remove("cat-loading");
  }
});