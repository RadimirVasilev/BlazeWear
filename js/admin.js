document.addEventListener("DOMContentLoaded", async () => {
  const supabase = window.sb || window.supabaseClient;

  if (!supabase) {
    alert("Supabase не е зареден. Провери supabaseClient.js.");
    return;
  }

  const OWNER_EMAIL = "radimirvasilev4@gmail.com";
  const FALLBACK_IMAGE = "https://dummyimage.com/600x420/111/fff&text=No+Image";
  const VIDEO_BUCKET = "3d-models";

  const AUDIENCE_LABELS = {
    men: "Мъже",
    women: "Жени",
    kids: "Деца",
  };

  const TYPE_LABELS = {
  tshirt: "Тениска",
  shirt: "Риза",
  hoodie: "Суитшърт",
  pants: "Панталон",
  jeans: "Дънки",
  skirt: "Пола",
  jacket: "Яке",
  coat: "Палто",
  shoes: "Обувки",
  boots: "Боти",
  accessories: "Аксесоар",
};

  const MAIN_CATEGORY_LABELS = {
    new: "Нови",
    apex: "Дрехи",
    shoes: "Обувки",
    accessories: "Аксесоари",
    sport: "Спорт",
    sale: "Разпродажба",
  };

  const SUBCATEGORY_LABELS = {
    tshirts: "Тениски",
    hoodies: "Блузи & суитшърти",
    shirts: "Ризи",
    jackets_coats: "Якета & палта",
    trousers: "Панталони",
    jeans: "Дънки",
    skirts: "Поли",
    tracksuits: "Анцузи",

    lifestyle: "Lifestyle",
    running: "Running",
    everyday: "Ежедневни",
    trekking: "Трекинг",
    premium: "Premium модели",
    outdoor: "Outdoor",

    hats: "Шапки",
    backpacks: "Раници",
    bags: "Чанти",
    belts: "Колани",
    scarves: "Шалове",
    gloves: "Ръкавици",
    hoods_caps: "Шапки & качулки",
    all_accessories: "Всички аксесоари",
  };

  const TYPE_OPTIONS_BY_AUDIENCE = {
    men: [
      { value: "tshirt", label: "Тениска" },
      { value: "shirt", label: "Риза" },
      { value: "hoodie", label: "Суитшърт" },
      { value: "tracksuit", label: "Анцуг" },
      { value: "pants", label: "Панталон" },
      { value: "jeans", label: "Дънки" },
      { value: "jacket", label: "Яке" },
      { value: "coat", label: "Палто" },
      { value: "shoes", label: "Обувки" },
      { value: "boots", label: "Боти" },
      { value: "accessories", label: "Аксесоар" },
    ],
    women: [
      { value: "tshirt", label: "Тениска" },
      { value: "shirt", label: "Риза" },
      { value: "hoodie", label: "Суитшърт" },
      { value: "tracksuit", label: "Анцуг" },
      { value: "pants", label: "Панталон" },
      { value: "jeans", label: "Дънки" },
      { value: "skirt", label: "Пола" },
      { value: "jacket", label: "Яке" },
      { value: "coat", label: "Палто" },
      { value: "shoes", label: "Обувки" },
      { value: "boots", label: "Боти" },
      { value: "accessories", label: "Аксесоар" },
    ],
    kids: [
      { value: "tshirt", label: "Тениска" },
      { value: "shirt", label: "Риза" },
      { value: "hoodie", label: "Суитшърт" },
      { value: "tracksuit", label: "Анцуг" },
      { value: "pants", label: "Панталон" },
      { value: "jeans", label: "Дънки" },
      { value: "jacket", label: "Яке" },
      { value: "coat", label: "Палто" },
      { value: "shoes", label: "Обувки" },
      { value: "boots", label: "Боти" },
      { value: "accessories", label: "Аксесоар" },
    ],
  };

  const SUBCATEGORY_OPTIONS = {
    tshirt: [{ value: "tshirts", label: "Тениски" }],
    shirt: [{ value: "shirts", label: "Ризи" }],
    hoodie: [{ value: "hoodies", label: "Блузи & суитшърти" }],
    tracksuit: [{ value: "tracksuits", label: "Анцузи" }],
    jacket: [{ value: "jackets_coats", label: "Якета & палта" }],
    coat: [{ value: "jackets_coats", label: "Якета & палта" }],
    pants: [{ value: "trousers", label: "Панталони" }],
    jeans: [{ value: "jeans", label: "Дънки" }],
    skirt: [{ value: "skirts", label: "Поли" }],
    shoes: [
      { value: "lifestyle", label: "Lifestyle" },
      { value: "running", label: "Running" },
      { value: "everyday", label: "Ежедневни" },
      { value: "trekking", label: "Трекинг" },
      { value: "premium", label: "Premium модели" },
      { value: "outdoor", label: "Outdoor" },
    ],
    boots: [
      { value: "everyday", label: "Ежедневни" },
      { value: "trekking", label: "Трекинг" },
      { value: "premium", label: "Premium модели" },
      { value: "outdoor", label: "Outdoor" },
    ],
    accessories: [
      { value: "hats", label: "Шапки" },
      { value: "backpacks", label: "Раници" },
      { value: "bags", label: "Чанти" },
      { value: "belts", label: "Колани" },
      { value: "scarves", label: "Шалове" },
      { value: "gloves", label: "Ръкавици" },
      { value: "hoods_caps", label: "Шапки & качулки" },
      { value: "all_accessories", label: "Всички аксесоари" },
    ],
  };

  async function requireAdmin() {
    const { data: authData, error: authErr } = await supabase.auth.getUser();
    const user = authData?.user;

    if (authErr || !user) {
      location.href = "login.html";
      return null;
    }

    const { data: prof, error: profErr } = await supabase
      .from("profiles")
      .select("id, role, email")
      .eq("id", user.id)
      .single();

    if (profErr || !prof) {
      alert("Профилът не е намерен.");
      location.href = "index.html";
      return null;
    }

    const isOwner =
      String(prof.email || user.email || "").toLowerCase() === OWNER_EMAIL.toLowerCase();

    if (Number(prof.role) !== 1 && !isOwner) {
      alert("Нямаш достъп до Admin панела.");
      location.href = "index.html";
      return null;
    }

    return {
      id: user.id,
      email: prof.email || user.email || "—",
      role: isOwner ? "owner" : prof.role,
      isOwner,
    };
  }

  const me = await requireAdmin();
  if (!me) return;

  const state = {
    products: [],
    orders: [],
    editingId: null,
    currentVideoUrl: "",
    filters: {
      q: "",
      cat: "all",
      min: null,
      max: null,
    },
  };

  const elMeEmail = document.getElementById("meEmail");
  const elMeRole = document.getElementById("meRole");
  const elGrid = document.getElementById("grid");
  const elEmpty = document.getElementById("empty");
  const elCount = document.getElementById("count");
  const elQ = document.getElementById("q");
  const elPriceMin = document.getElementById("priceMin");
  const elPriceMax = document.getElementById("priceMax");
  const elCatChips = document.getElementById("catChips");
  const elBtnClear = document.getElementById("btnClear");
  const elBtnLogout = document.getElementById("btnLogout");
  const elBtnBackToSite = document.getElementById("btnBackToSite");

  const usersModal = document.getElementById("usersModal");
  const usersRows = document.getElementById("usersRows");
  const btnOpenUsers = document.getElementById("btnOpenUsers");
  const navDashboard = document.getElementById("navDashboard");
  const navUsers = document.getElementById("navUsers");
  const navOrders = document.getElementById("navOrders");
  const navReviews = document.getElementById("navReviews");
  const productsSection = document.getElementById("productsSection");
  const ordersSection = document.getElementById("ordersSection");
  const ordersList = document.getElementById("ordersList");
  const ordersEmpty = document.getElementById("ordersEmpty");
  const btnReloadOrders = document.getElementById("btnReloadOrders");
  const reviewsSection = document.getElementById("reviewsSection");
  const reviewsList = document.getElementById("reviewsList");
  const btnReloadReviews = document.getElementById("btnReloadReviews");
  const toolbar = document.querySelector(".toolbar");

  const adminEmailInput = document.getElementById("adminEmailInput");
  const btnAddAdminByEmail = document.getElementById("btnAddAdminByEmail");

  const productModal = document.getElementById("productModal");
  const productModalTitle = document.getElementById("productModalTitle");
  const btnAddProduct = document.getElementById("btnAddProduct");
  const btnSaveProduct = document.getElementById("btnSaveProduct");

  const pName = document.getElementById("pName");
  const pAudience = document.getElementById("pAudience");
  const pType = document.getElementById("pType");
  const pMainCategory = document.getElementById("pMainCategory");
  const pSubcategory = document.getElementById("pSubcategory");
  const pPrice = document.getElementById("pPrice");
  const pImg = document.getElementById("pImg");
  const pVideoUrl = document.getElementById("pVideoUrl");
  const pVideoFile = document.getElementById("pVideoFile");
  const pImgPreview = document.getElementById("pImgPreview");
  const pStock = document.getElementById("pStock");
  const pStockS = document.getElementById("pStockS");
  const pStockM = document.getElementById("pStockM");
  const pStockL = document.getElementById("pStockL");
  const pStockXL = document.getElementById("pStockXL");
  const pDescription = document.getElementById("pDescription");

  const imageLightbox = document.getElementById("imageLightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxClose = document.getElementById("lightboxClose");

  if (elMeEmail) elMeEmail.textContent = me.email || "—";
  if (elMeRole) elMeRole.textContent = me.isOwner ? "owner" : "admin";


  function readSizeStockInputs() {
    return {
      S: Math.max(0, parseInt(pStockS?.value || 0, 10) || 0),
      M: Math.max(0, parseInt(pStockM?.value || 0, 10) || 0),
      L: Math.max(0, parseInt(pStockL?.value || 0, 10) || 0),
      XL: Math.max(0, parseInt(pStockXL?.value || 0, 10) || 0),
    };
  }

  function getTotalSizeStock(sizeStock) {
    return Object.values(sizeStock || {}).reduce((sum, value) => sum + (Number(value) || 0), 0);
  }

  function setSizeStockInputs(sizeStock) {
    const stock = sizeStock && typeof sizeStock === "object" ? sizeStock : {};
    if (pStockS) pStockS.value = Number(stock.S ?? stock.s ?? 0) || 0;
    if (pStockM) pStockM.value = Number(stock.M ?? stock.m ?? 0) || 0;
    if (pStockL) pStockL.value = Number(stock.L ?? stock.l ?? 0) || 0;
    if (pStockXL) pStockXL.value = Number(stock.XL ?? stock.xl ?? 0) || 0;
    const total = getTotalSizeStock(readSizeStockInputs());
    if (pStock) pStock.value = String(total);
  }

  [pStockS, pStockM, pStockL, pStockXL].forEach((input) => {
    input?.addEventListener("input", () => {
      if (pStock) pStock.value = String(getTotalSizeStock(readSizeStockInputs()));
    });
  });

  function money(v) {
    return "€" + Number(v || 0).toFixed(2);
  }

  function openImageLightbox(src) {
    if (!imageLightbox || !lightboxImg) return;
    lightboxImg.src = src || FALLBACK_IMAGE;
    imageLightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeImageLightbox() {
    if (!imageLightbox || !lightboxImg) return;
    imageLightbox.setAttribute("aria-hidden", "true");
    lightboxImg.src = "";
    document.body.style.overflow = "";
  }

  function setActiveNav(activeLink) {
    document.querySelectorAll(".side-link").forEach((link) => link.classList.remove("active"));
    activeLink?.classList.add("active");
  }

  function showDashboardSection() {
    if (productsSection) productsSection.hidden = false;
    if (toolbar) toolbar.hidden = false;
    if (ordersSection) ordersSection.hidden = true;
    if (reviewsSection) reviewsSection.hidden = true;
    setActiveNav(navDashboard);
  }

  function showOrdersSection() {
    if (productsSection) productsSection.hidden = true;
    if (toolbar) toolbar.hidden = true;
    if (ordersSection) ordersSection.hidden = false;
    if (reviewsSection) reviewsSection.hidden = true;
    setActiveNav(navOrders);
  }

  function showReviewsSection() {
    if (productsSection) productsSection.hidden = true;
    if (toolbar) toolbar.hidden = true;
    if (ordersSection) ordersSection.hidden = true;
    if (reviewsSection) reviewsSection.hidden = false;
    setActiveNav(navReviews);
  }

  lightboxClose?.addEventListener("click", closeImageLightbox);
  imageLightbox?.addEventListener("click", (e) => {
    if (e.target === imageLightbox || e.target.classList.contains("lightbox-overlay")) {
      closeImageLightbox();
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeImageLightbox();
  });

  function setModal(id, open) {
    const el = document.getElementById(id);
    if (el) el.setAttribute("aria-hidden", open ? "false" : "true");
  }

  function activeToggle(container, selector, activeEl) {
    if (!container || !activeEl) return;
    container.querySelectorAll(selector).forEach((el) => el.classList.remove("active"));
    activeEl.classList.add("active");
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function isOwnerEmail(email) {
    return String(email || "").toLowerCase() === OWNER_EMAIL.toLowerCase();
  }

  function normalizeImageInput(value) {
    const raw = String(value || "").trim();
    if (!raw) return "";

    const imgMatch = raw.match(/<img[^>]+src=["']([^"']+)["']/i);
    if (imgMatch && imgMatch[1]) {
      return imgMatch[1].trim();
    }

    if (/^https?:\/\//i.test(raw)) {
      return raw;
    }

    return raw;
  }

  function normalizeVideoInput(value) {
    const raw = String(value || "").trim();
    if (!raw) return "";
    if (/^https?:\/\//i.test(raw)) return raw;
    return raw;
  }

  function getAudienceLabel(value) {
    return AUDIENCE_LABELS[value] || value || "—";
  }

  function getTypeLabel(value) {
    return TYPE_LABELS[value] || value || "—";
  }

  function getMainCategoryLabel(value) {
    return MAIN_CATEGORY_LABELS[value] || value || "—";
  }

  function getSubcategoryLabel(value) {
    if (!value) return "Няма";
    return SUBCATEGORY_LABELS[value] || value;
  }

  function getTypeOptionsForAudience(audience) {
    return TYPE_OPTIONS_BY_AUDIENCE[audience] || TYPE_OPTIONS_BY_AUDIENCE.men;
  }

  function isTypeAllowedForAudience(audience, typeValue) {
    return getTypeOptionsForAudience(audience).some((item) => item.value === typeValue);
  }

  function populateTypeOptions(audience, selectedValue = "") {
    if (!pType) return;

    const options = getTypeOptionsForAudience(audience);

    pType.innerHTML = options
      .map((opt) => `<option value="${opt.value}">${opt.label}</option>`)
      .join("");

    const nextValue =
      selectedValue && isTypeAllowedForAudience(audience, selectedValue)
        ? selectedValue
        : options[0]?.value || "";

    pType.value = nextValue;
    populateSubcategoryOptions(nextValue, "");
  }

  function populateSubcategoryOptions(typeValue, selectedValue = "") {
    if (!pSubcategory) return;

    const options = SUBCATEGORY_OPTIONS[typeValue] || [];

    if (!options.length) {
      pSubcategory.innerHTML = `<option value="">Няма</option>`;
      pSubcategory.value = "";
      return;
    }

    pSubcategory.innerHTML = `
      <option value="">Избери подкатегория</option>
      ${options.map((opt) => `<option value="${opt.value}">${opt.label}</option>`).join("")}
    `;

    const isValidSelected = selectedValue && options.some((opt) => opt.value === selectedValue);
    pSubcategory.value = isValidSelected ? selectedValue : "";
  }

  function updateImagePreview() {
    if (!pImgPreview) return;
    const normalized = normalizeImageInput(pImg?.value || "");
    pImgPreview.src = normalized || FALLBACK_IMAGE;
  }

  function buildVideoPath(file) {
    const ext = "mp4";
    const base = String(file.name || "video")
      .replace(/\.[^/.]+$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");

    return `products/${Date.now()}-${base || "video"}.${ext}`;
  }

  async function uploadVideoFile(file) {
    if (!file) return "";

    const isMp4 =
      file.type === "video/mp4" ||
      String(file.name || "").toLowerCase().endsWith(".mp4");

    if (!isMp4) {
      throw new Error("Моля, качи .mp4 видео.");
    }

    const filePath = buildVideoPath(file);

    const { error: uploadError } = await supabase.storage
      .from(VIDEO_BUCKET)
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
      });

    if (uploadError) {
      throw new Error(uploadError.message || "Грешка при качване на видеото.");
    }

    const { data } = supabase.storage.from(VIDEO_BUCKET).getPublicUrl(filePath);
    return data?.publicUrl || "";
  }

  async function resolveVideoUrl() {
    const manualUrl = normalizeVideoInput(pVideoUrl?.value || "");
    const file = pVideoFile?.files?.[0] || null;

    if (manualUrl) return manualUrl;
    if (file) return await uploadVideoFile(file);
    return state.currentVideoUrl || "";
  }

  function resetProductForm() {
    if (pName) pName.value = "";
    if (pAudience) pAudience.value = "men";
    if (pMainCategory) pMainCategory.value = "new";
    populateTypeOptions("men", "tshirt");
    if (pPrice) pPrice.value = "";
    if (pImg) pImg.value = "";
    if (pVideoUrl) pVideoUrl.value = "";
    if (pVideoFile) pVideoFile.value = "";
    if (pStock) pStock.value = "0";
    setSizeStockInputs({ S: 0, M: 0, L: 0, XL: 0 });
    if (pDescription) pDescription.value = "";
    if (pImgPreview) pImgPreview.src = FALLBACK_IMAGE;
    state.editingId = null;
    state.currentVideoUrl = "";
  }

  async function loadProducts() {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("id", { ascending: true });

    if (error) {
      console.error(error);
      if (elEmpty) {
        elEmpty.hidden = false;
        elEmpty.textContent = "Грешка при зареждане: " + error.message;
      }
      return;
    }

    state.products = (data || []).map((row) => {
      const audience = row.audience || row.category || "men";

      return {
        id: String(row.id),
        name: row.name || "",
        description: row.description || "",
        audience,
        category: row.category || audience,
        productType: row.product_type || "",
        mainCategory: row.main_category || "",
        subcategory: row.subcategory || "",
        price: Number(row.price || 0),
        img: row.image_url || "",
        videoUrl: row.video_url || "",
        size_stock: row.size_stock || row.stock_by_size || {
          S: 0,
          M: 0,
          L: 0,
          XL: 0,
        },
        stock: Object.values(
          row.size_stock || row.stock_by_size || {
            S: 0,
            M: 0,
            L: 0,
            XL: 0,
          }
        ).reduce((sum, value) => sum + (Number(value) || 0), 0),
      };
    });

    render();
  }

  function applyFilters(list) {
    const f = state.filters;

    return list.filter((p) => {
      if (f.cat !== "all" && p.audience !== f.cat) return false;

      if (f.q) {
        const q = f.q.toLowerCase();
        const hay = `${p.name} ${p.description} ${p.audience} ${p.productType} ${p.mainCategory} ${p.subcategory}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      const price = Number(p.price || 0);
      if (f.min != null && price < f.min) return false;
      if (f.max != null && price > f.max) return false;

      return true;
    });
  }

  function render() {
    const items = applyFilters(state.products);

    if (elCount) elCount.textContent = String(items.length);
    if (!elGrid) return;

    elGrid.innerHTML = items
      .map(
        (p) => `
      <article class="card">
        <div class="card-top">
          <div class="badge">${escapeHtml(getAudienceLabel(p.audience))}</div>
          <img
            class="card-img"
            src="${escapeHtml(p.img || FALLBACK_IMAGE)}"
            alt="${escapeHtml(p.name)}"
          >
        </div>
        <div class="card-body">
          <div class="price"><span class="now">${money(p.price)}</span></div>
          <div class="name">${escapeHtml(p.name)}</div>
          <div class="meta-stack">
            <div class="meta-line"><strong>За кого:</strong> <span>${escapeHtml(getAudienceLabel(p.audience))}</span></div>
            <div class="meta-line"><strong>Вид:</strong> <span>${escapeHtml(getTypeLabel(p.productType))}</span></div>
            <div class="meta-line"><strong>Категория:</strong> <span>${escapeHtml(getMainCategoryLabel(p.mainCategory))}</span></div>
            <div class="meta-line"><strong>Подкатегория:</strong> <span>${escapeHtml(getSubcategoryLabel(p.subcategory))}</span></div>
            <div class="meta-line"><strong>Видео:</strong> <span>${p.videoUrl ? "Да" : "Не"}</span></div>
            <div class="meta-line"><strong>Наличност:</strong> <span>${p.stock}</span></div>
          </div>
        </div>
        <div class="card-actions">
          <button class="icon-btn" type="button" title="Edit" data-edit="${p.id}">✎</button>
          <button class="icon-btn" type="button" title="Delete" data-del="${p.id}">🗑</button>
        </div>
      </article>
    `
      )
      .join("");

    elGrid.querySelectorAll("[data-edit]").forEach((btn) => {
      btn.addEventListener("click", () => openEditModal(btn.dataset.edit));
    });

    elGrid.querySelectorAll("[data-del]").forEach((btn) => {
      btn.addEventListener("click", () => deleteProduct(btn.dataset.del));
    });

    if (elEmpty) elEmpty.hidden = items.length !== 0;
  }

  function openAddModal() {
    if (productModalTitle) productModalTitle.textContent = "Add Product";
    resetProductForm();
    setModal("productModal", true);
  }

  function openEditModal(id) {
    const p = state.products.find((x) => x.id === id);
    if (!p) return;

    state.editingId = id;
    state.currentVideoUrl = p.videoUrl || "";

    if (productModalTitle) productModalTitle.textContent = "Edit Product";
    if (pName) pName.value = p.name;
    if (pAudience) pAudience.value = p.audience || "men";
    if (pMainCategory) pMainCategory.value = p.mainCategory || "new";

    populateTypeOptions(p.audience || "men", p.productType || "tshirt");
    populateSubcategoryOptions(p.productType || "tshirt", p.subcategory || "");

    if (pPrice) pPrice.value = p.price;
    if (pImg) pImg.value = p.img;
    if (pVideoUrl) pVideoUrl.value = p.videoUrl || "";
    if (pVideoFile) pVideoFile.value = "";
    setSizeStockInputs(p.size_stock || p.stock_by_size || { S: p.stock || 0, M: 0, L: 0, XL: 0 });
    if (pDescription) pDescription.value = p.description;

    updateImagePreview();
    setModal("productModal", true);
  }

  async function saveProduct() {
    const name = (pName?.value || "").trim();
    const audience = pAudience?.value || "men";
    const productType = pType?.value || "tshirt";
    const mainCategory = pMainCategory?.value || "new";
    const subcategory = pSubcategory?.value || "";
    const price = parseFloat(pPrice?.value || 0);
    const img = normalizeImageInput(pImg?.value || "");
    const sizeStock = readSizeStockInputs();
    const stock = getTotalSizeStock(sizeStock);
    const desc = (pDescription?.value || "").trim();

    if (!name) {
      alert("Попълни име на продукта.");
      return;
    }

    if (!isTypeAllowedForAudience(audience, productType)) {
      alert("Избраният вид продукт не е позволен за тази група.");
      return;
    }

    if (!Number.isFinite(price) || price < 0) {
      alert("Попълни валидна цена.");
      return;
    }

    if (!Number.isInteger(stock) || stock < 0) {
      alert("Попълни валидна наличност.");
      return;
    }

    btnSaveProduct?.setAttribute("disabled", "disabled");

    try {
      const resolvedVideoUrl = await resolveVideoUrl();

      const payload = {
        name,
        category: audience,
        audience,
        product_type: productType,
        main_category: mainCategory,
        subcategory,
        price,
        image_url: img,
        video_url: resolvedVideoUrl || null,
        size_stock: sizeStock,
        description: desc,
      };

      let error;

      if (state.editingId) {
        ({ error } = await supabase
          .from("products")
          .update(payload)
          .eq("id", state.editingId));
      } else {
        ({ error } = await supabase.from("products").insert(payload));
      }

      if (error) {
        throw new Error(error.message || "Грешка при запис.");
      }

      resetProductForm();
      setModal("productModal", false);
      await loadProducts();
    } catch (err) {
      alert("Грешка при запис: " + (err?.message || "Неизвестна грешка"));
    } finally {
      btnSaveProduct?.removeAttribute("disabled");
    }
  }

  async function deleteProduct(id) {
    if (!confirm("Изтрий продукта?")) return;

    const { error } = await supabase.from("products").delete().eq("id", id);

    if (error) {
      alert("Грешка при изтриване: " + error.message);
      return;
    }

    await loadProducts();
  }


  function getOrderItemSize(item) {
    return item.size || item.selected_size || item.product_size || item.variant_size || "—";
  }

  function getOrderCreatedAt(order) {
    const raw = order.created_at || order.inserted_at || order.createdAt || order.date || null;
    if (!raw) return "—";
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return String(raw);
    return d.toLocaleString("bg-BG");
  }

  async function loadOrders() {
    if (!ordersList) return;

    ordersList.innerHTML = `<div class="note">Зареждане на поръчките...</div>`;
    if (ordersEmpty) ordersEmpty.hidden = true;

    const { data: orders, error: ordersError } = await supabase
      .from("orders")
      .select("*")
      .order("id", { ascending: false });

    if (ordersError) {
      console.error(ordersError);
      ordersList.innerHTML = `<div class="note">Грешка при зареждане: ${escapeHtml(ordersError.message)}</div>`;
      return;
    }

    if (!orders || orders.length === 0) {
      ordersList.innerHTML = "";
      if (ordersEmpty) ordersEmpty.hidden = false;
      return;
    }

    const orderIds = orders.map((order) => order.id);

    const { data: orderItems, error: itemsError } = await supabase
      .from("order_items")
      .select("*")
      .in("order_id", orderIds);

    if (itemsError) {
      console.error(itemsError);
      ordersList.innerHTML = `<div class="note">Грешка при зареждане на продуктите към поръчките: ${escapeHtml(itemsError.message)}</div>`;
      return;
    }

    const productIds = [...new Set((orderItems || []).map((item) => item.product_id).filter(Boolean))];
    let productsById = {};

    if (productIds.length) {
      const { data: products, error: productsError } = await supabase
        .from("products")
        .select("id, name, image_url, price, size_stock")
        .in("id", productIds);

      if (productsError) {
        console.error(productsError);
      } else {
        productsById = Object.fromEntries((products || []).map((product) => [String(product.id), product]));
      }
    }

    const itemsByOrderId = {};
    (orderItems || []).forEach((item) => {
      const key = String(item.order_id);
      if (!itemsByOrderId[key]) itemsByOrderId[key] = [];
      itemsByOrderId[key].push(item);
    });

    state.orders = orders;

    ordersList.innerHTML = orders.map((order) => {
      const items = itemsByOrderId[String(order.id)] || [];
      const total = Number(order.total_price ?? order.total ?? order.final_total ?? 0);
      const status = order.status || "pending";
      const userText = order.user_email || order.email || order.user_id || "—";

      const productsHtml = items.length
        ? items.map((item) => {
            const product = productsById[String(item.product_id)] || {};
            const name = item.product_name || product.name || `Продукт #${item.product_id || "—"}`;
            const img = item.image_url || product.image_url || FALLBACK_IMAGE;
            const qty = Number(item.quantity || item.qty || 1);
            const price = Number(item.price || product.price || 0);
            const size = getOrderItemSize(item);

            return `
              <div class="order-product-row">
                <img
                  class="order-product-thumb"
                  src="${escapeHtml(img)}"
                  alt="${escapeHtml(name)}"
                  data-preview="${escapeHtml(img)}"
                  loading="lazy"
                >
                <div class="order-product-info">
                  <div class="order-product-name">${escapeHtml(name)}</div>
                  <div class="order-product-meta">Размер: ${escapeHtml(size)} · Количество: ${qty} бр. · Цена: ${money(price)}</div>
                  <div class="order-product-meta">Общо за продукта: ${money(price * qty)}</div>
                </div>
              </div>
            `;
          }).join("")
        : `<div class="note">Няма продукти към тази поръчка.</div>`;

      return `
        <article class="order-card">
          <div class="order-card-head">
            <div>
              <h3>Поръчка #${escapeHtml(order.id)}</h3>
              <p>${escapeHtml(getOrderCreatedAt(order))}</p>
            </div>
            <div class="order-card-summary">
              <span class="order-status">${escapeHtml(status)}</span>
              <strong>${money(total)}</strong>
            </div>
          </div>

          <div class="order-meta-grid">
            <div><strong>Клиент:</strong> ${escapeHtml(userText)}</div>
            <div><strong>Продукти:</strong> ${items.length}</div>
          </div>

          <div class="order-products-list">
            ${productsHtml}
          </div>
        </article>
      `;
    }).join("");

    ordersList.querySelectorAll("[data-preview]").forEach((img) => {
      img.addEventListener("click", () => {
        openImageLightbox(img.dataset.preview || FALLBACK_IMAGE);
      });
    });
  }


  async function loadReviews() {
    if (!reviewsList) return;

    reviewsList.innerHTML = `<div class="note">Зареждане на ревютата...</div>`;

    const { data: productReviews, error: productError } = await supabase
      .from("product_reviews")
      .select("id, user_id, product_id, rating, content, review, created_at")
      .order("created_at", { ascending: false });

    const { data: storeReviews, error: storeError } = await supabase
      .from("store_reviews")
      .select("id, user_id, content, review, created_at")
      .order("created_at", { ascending: false });

    if (productError || storeError) {
      const message = productError?.message || storeError?.message || "Неизвестна грешка";
      reviewsList.innerHTML = `<div class="note">Грешка при зареждане: ${escapeHtml(message)}</div>`;
      return;
    }

    const allReviews = [
      ...(productReviews || []).map((item) => ({ ...item, reviewType: "product" })),
      ...(storeReviews || []).map((item) => ({ ...item, reviewType: "store" })),
    ].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));

    if (!allReviews.length) {
      reviewsList.innerHTML = `<div class="note">Няма ревюта.</div>`;
      return;
    }

    const userIds = [...new Set(allReviews.map((review) => review.user_id).filter(Boolean))];
    let profilesById = {};

    if (userIds.length) {
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("id, full_name, email")
        .in("id", userIds);

      if (!profilesError) {
        profilesById = Object.fromEntries((profiles || []).map((profile) => [String(profile.id), profile]));
      }
    }

    const productIds = [...new Set(allReviews.map((review) => review.product_id).filter(Boolean))];
    let productsById = {};

    if (productIds.length) {
      const { data: products, error: productsError } = await supabase
        .from("products")
        .select("id, name, image_url, audience, category")
        .in("id", productIds);

      if (!productsError) {
        productsById = Object.fromEntries((products || []).map((product) => [String(product.id), product]));
      }
    }

    reviewsList.innerHTML = allReviews.map((review) => {
      const profile = profilesById[String(review.user_id)] || {};
      const username = profile.full_name || profile.email || review.user_id || "BlazeWear User";
      const text = review.content || review.review || "—";
      const createdAt = review.created_at ? new Date(review.created_at).toLocaleString("bg-BG") : "—";
      const isProductReview = review.reviewType === "product";
      const product = productsById[String(review.product_id)] || {};
      const productName = product.name || review.product_id || "—";
      const audience = String(product.audience || product.category || "").toLowerCase();
      const productPage =
      audience === "kids" ? "productKids.html" :
      audience === "women" ? "productWoman.html" :
      audience === "men" ? "productMen.html" :
      "productAll.html";
      const productUrl = `${productPage}?id=${encodeURIComponent(review.product_id)}`;
      const productImg = product.image_url || FALLBACK_IMAGE;
      const rating = review.rating ? `${Number(review.rating).toFixed(Number(review.rating) % 1 ? 1 : 0)}/5 ⭐` : "—";
      const table = isProductReview ? "product_reviews" : "store_reviews";

      return `
        <article class="order-card admin-review-card">
          <div class="order-card-head">
            <div>
              <h3>${escapeHtml(username)}</h3>
              <p>${escapeHtml(createdAt)}</p>
            </div>
            <div class="order-card-summary">
              <span class="order-status">${isProductReview ? "Продукт" : "Магазин"}</span>
              ${isProductReview ? `<strong>${escapeHtml(rating)}</strong>` : ""}
            </div>
          </div>

          ${isProductReview ? `
            <div class="order-meta-grid admin-review-meta">
              <div><strong>Продукт:</strong> ${escapeHtml(productName)}</div>
              <div><strong>Product ID:</strong> ${escapeHtml(review.product_id || "—")}</div>
            </div>
          ` : ""}
          ${isProductReview ? `
          <a class="admin-review-product-preview" href="${escapeHtml(productUrl)}">
          <img src="${escapeHtml(productImg)}" alt="${escapeHtml(productName)}">
          <span>Виж продукта</span>
          </a>
          ` : ""}

          <div class="admin-review-text">${escapeHtml(text)}</div>

          <div class="admin-review-actions">
            <button
              class="btn btn-ghost btnDeleteReview"
              type="button"
              data-id="${escapeHtml(review.id)}"
              data-table="${escapeHtml(table)}"
            >
              Изтрий ревю
            </button>
          </div>
        </article>
      `;
    }).join("");

    reviewsList.querySelectorAll(".btnDeleteReview").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.id;
        const table = btn.dataset.table;

        if (!id || !table) return;
        if (!confirm("Да изтрия ли това ревю?")) return;

        const { error } = await supabase
          .from(table)
          .delete()
          .eq("id", id);

        if (error) {
          alert("Грешка при изтриване: " + error.message);
          return;
        }

        await loadReviews();
      });
    });
  }

  async function loadUsers() {
    if (!usersRows) return;

    usersRows.innerHTML = "<div class='note'>Зареждане...</div>";

    const { data, error } = await supabase
      .from("profiles")
      .select("id, role, email")
      .order("email", { ascending: true });

    if (error) {
      usersRows.innerHTML = `<div class="note">Грешка: ${escapeHtml(error.message)}</div>`;
      return;
    }

    if (!data || data.length === 0) {
      usersRows.innerHTML = "<div class='note'>Няма потребители.</div>";
      return;
    }

    usersRows.innerHTML = data
      .map((u) => {
        const owner = isOwnerEmail(u.email);
        const isAdmin = owner || Number(u.role) === 1;

        let roleLabel = "user";
        if (owner) roleLabel = "owner";
        else if (isAdmin) roleLabel = "admin";

        let actionHtml = `<span style="opacity:.65;">—</span>`;

        if (owner) {
          actionHtml = `<span class="role-pill admin">Protected</span>`;
        } else if (me.isOwner) {
          actionHtml = isAdmin
            ? `<button class="btn btn-ghost" data-setrole="0" data-id="${u.id}" data-email="${escapeHtml(u.email || "")}" type="button">Remove admin</button>`
            : `<button class="btn btn-primary" data-setrole="1" data-id="${u.id}" data-email="${escapeHtml(u.email || "")}" type="button">Make admin</button>`;
        }

        return `
        <div class="users-row">
          <div>${escapeHtml(u.email || u.id)}</div>
          <div>
            <span class="role-pill ${owner || isAdmin ? "admin" : "user"}">${roleLabel}</span>
          </div>
          <div style="display:flex;justify-content:flex-end">
            ${actionHtml}
          </div>
        </div>
      `;
      })
      .join("");

    usersRows.querySelectorAll("[data-setrole]").forEach((btn) => {
      btn.addEventListener("click", () => {
        setUserRole(btn.dataset.id, btn.dataset.setrole, btn.dataset.email);
      });
    });
  }

  async function setUserRole(userId, roleVal, email = "") {
    const role = Number(roleVal) === 1 ? 1 : 0;

    if (!me.isOwner) {
      alert("Само owner може да сменя admin роли.");
      return;
    }

    if (isOwnerEmail(email)) {
      alert("Owner акаунтът не може да бъде променян.");
      return;
    }

    const { error } = await supabase
      .from("profiles")
      .update({ role })
      .eq("id", userId);

    if (error) {
      alert("Грешка: " + error.message);
      return;
    }

    await loadUsers();
  }

  async function addAdminByEmail() {
    if (!me.isOwner) {
      alert("Само owner може да добавя admin.");
      return;
    }

    const email = (adminEmailInput?.value || "").trim().toLowerCase();

    if (!email) {
      alert("Въведи email.");
      return;
    }

    const { data, error } = await supabase
      .from("profiles")
      .select("id, email, role")
      .ilike("email", email)
      .maybeSingle();

    if (error) {
      alert("Грешка при търсене: " + error.message);
      return;
    }

    if (!data) {
      alert("Няма потребител с този email.");
      return;
    }

    if (isOwnerEmail(data.email)) {
      alert("Този акаунт вече е owner.");
      return;
    }

    const { error: updateError } = await supabase
      .from("profiles")
      .update({ role: 1 })
      .eq("id", data.id);

    if (updateError) {
      alert("Грешка при добавяне на admin: " + updateError.message);
      return;
    }

    if (adminEmailInput) adminEmailInput.value = "";
    await loadUsers();
    alert("Успешно добави admin.");
  }

  if (elQ) {
    elQ.addEventListener("input", () => {
      state.filters.q = elQ.value.trim();
      render();
    });
  }

  if (elPriceMin) {
    elPriceMin.addEventListener("input", () => {
      state.filters.min = elPriceMin.value === "" ? null : Number(elPriceMin.value);
      render();
    });
  }

  if (elPriceMax) {
    elPriceMax.addEventListener("input", () => {
      state.filters.max = elPriceMax.value === "" ? null : Number(elPriceMax.value);
      render();
    });
  }

  if (elCatChips) {
    elCatChips.innerHTML = `
      <button class="chip active" data-cat="all" type="button">All</button>
      <button class="chip" data-cat="men" type="button">Мъже</button>
      <button class="chip" data-cat="women" type="button">Жени</button>
      <button class="chip" data-cat="kids" type="button">Деца</button>
    `;

    elCatChips.querySelectorAll(".chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        activeToggle(elCatChips, ".chip", chip);
        state.filters.cat = chip.dataset.cat || "all";
        render();
      });
    });
  }

  if (elBtnClear) {
    elBtnClear.addEventListener("click", () => {
      state.filters = {
        q: "",
        cat: "all",
        min: null,
        max: null,
      };

      if (elQ) elQ.value = "";
      if (elPriceMin) elPriceMin.value = "";
      if (elPriceMax) elPriceMax.value = "";
      elCatChips?.querySelector('[data-cat="all"]')?.click();
      render();
    });
  }

  if (elBtnBackToSite) {
    elBtnBackToSite.addEventListener("click", () => {
      location.href = "index.html";
    });
  }

  if (elBtnLogout) {
    elBtnLogout.addEventListener("click", async () => {
      await supabase.auth.signOut();
      location.href = "index.html";
    });
  }

  const openUsersModal = async () => {
    setModal("usersModal", true);
    await loadUsers();
  };

  if (btnOpenUsers) btnOpenUsers.addEventListener("click", openUsersModal);

  if (navUsers) {
    navUsers.addEventListener("click", (e) => {
      e.preventDefault();
      openUsersModal();
    });
  }

  if (btnAddAdminByEmail) {
    btnAddAdminByEmail.addEventListener("click", addAdminByEmail);
  }

  if (adminEmailInput) {
    adminEmailInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        addAdminByEmail();
      }
    });
  }

  if (navDashboard) {
    navDashboard.addEventListener("click", (e) => {
      e.preventDefault();
      showDashboardSection();
    });
  }

  if (navOrders) {
    navOrders.addEventListener("click", async (e) => {
      e.preventDefault();
      showOrdersSection();
      await loadOrders();
    });
  }

  if (navReviews) {
    navReviews.addEventListener("click", async (e) => {
      e.preventDefault();
      showReviewsSection();
      await loadReviews();
    });
  }

  if (btnReloadOrders) {
    btnReloadOrders.addEventListener("click", loadOrders);
  }

  if (btnReloadReviews) {
    btnReloadReviews.addEventListener("click", loadReviews);
  }

  if (usersModal) {
    usersModal.addEventListener("click", (e) => {
      const closeBtn = e.target.closest("[data-close]");

      if (closeBtn) {
        setModal("usersModal", false);
        return;
      }

      if (e.target === usersModal) {
        setModal("usersModal", false);
      }
    });
  }

  if (btnAddProduct) {
    btnAddProduct.addEventListener("click", openAddModal);
  }

  if (btnSaveProduct) {
    btnSaveProduct.addEventListener("click", saveProduct);
  }

  if (pAudience) {
    pAudience.addEventListener("change", () => {
      populateTypeOptions(pAudience.value || "men", "");
    });
  }

  if (pType) {
    pType.addEventListener("change", () => {
      populateSubcategoryOptions(pType.value || "", "");
    });
  }

  if (pImg) {
    pImg.addEventListener("input", updateImagePreview);
    pImg.addEventListener("change", updateImagePreview);
  }

  if (pImgPreview) {
    pImgPreview.addEventListener("error", () => {
      pImgPreview.src = FALLBACK_IMAGE;
    });
  }

  if (productModal) {
    const closeBtns = productModal.querySelectorAll("[data-closeProduct]");
    closeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        resetProductForm();
        setModal("productModal", false);
      });
    });

    productModal.addEventListener("click", (e) => {
      if (e.target === productModal) {
        resetProductForm();
        setModal("productModal", false);
      }
    });
  }

  resetProductForm();
  await loadProducts();
});