document.addEventListener("DOMContentLoaded", async () => {
  const supabase = window.sb || window.supabaseClient || null;

  const FALLBACK_IMAGE = "https://via.placeholder.com/700x900/1f1140/ffffff?text=Kids+Product";

  const mainImage = document.getElementById("productMainImage");
  const mainVideo = document.getElementById("productMainVideo");
  const thumbsWrap = document.getElementById("productThumbs");
  const brandEl = document.getElementById("productBrand");
  const titleEl = document.getElementById("productTitle");
  const priceCurrentEl = document.getElementById("productPriceCurrent");
  const priceOldEl = document.getElementById("productPriceOld");
  const discountEl = document.getElementById("productDiscount");
  const detailsListEl = document.getElementById("productDetailsList");
  const sizeOptionsEl = document.getElementById("sizeOptions");
  const addToCartBtn = document.getElementById("productAddToCart");
  const backCrumbEl = document.getElementById("backCrumb");

  const recoTrack = document.getElementById("recoTrack");
  const recoSort = document.getElementById("recoSort");
  const recoPrev = document.getElementById("recoPrev");
  const recoNext = document.getElementById("recoNext");

  let recoDots = document.getElementById("recoDots");

  if (!recoDots && recoTrack) {
    recoDots = document.createElement("div");
    recoDots.className = "reco-dots";
    recoDots.id = "recoDots";

    const recoCarousel = recoTrack.closest(".reco-carousel");
    if (recoCarousel) {
      recoCarousel.insertAdjacentElement("afterend", recoDots);
    }
  }

  const sizeChartLink = document.getElementById("sizeChartLink");
  const sizeModal = document.getElementById("sizeModal");
  const sizeModalClose = document.querySelector(".size-modal-close");
  const sizeModalBackdrop = document.querySelector(".size-modal-backdrop");
  const sizeChartClothes = document.getElementById("sizeChartClothes");
  const sizeChartShoes = document.getElementById("sizeChartShoes");

  const params = new URLSearchParams(window.location.search);
  const productId = params.get("id");

  let currentProduct = null;
  let selectedSize = null;
  let allKidsProducts = [];
  let recoPage = 0;

  function formatPrice(value) {
    return `€${Number(value || 0).toFixed(2)}`;
  }

  function getSizePriceAdjustment(size) {
    const sizeKey = String(size || "").trim().toUpperCase();
    const adjustments = { S: -2, M: -1, L: 0, XL: 2 };
    return Object.prototype.hasOwnProperty.call(adjustments, sizeKey) ? adjustments[sizeKey] : 0;
  }

  function getSelectedPrice(product) {
    const basePrice = Number(product?.price || 0);
    return Math.max(0, basePrice + getSizePriceAdjustment(selectedSize));
  }

  function normalize(value) {
    return String(value || "").trim().toLowerCase();
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function isShoesProduct(product) {
    const productType = normalize(product.product_type);
    const subcategory = normalize(product.subcategory);
    const mainCategory = normalize(product.main_category);

    return (
      productType === "shoes" ||
      productType === "boots" ||
      mainCategory === "shoes" ||
      ["lifestyle", "running", "everyday", "trekking", "premium", "outdoor"].includes(subcategory)
    );
  }

  function getProductName(product) {
    return product?.name || "Продукт";
  }

  function getProductImage(product) {
    const img = String(product?.image_url || "").trim();
    if (/^https?:\/\//i.test(img)) return img;
    return FALLBACK_IMAGE;
  }

  function getProductVideo(product) {
    const vid = String(product?.video_url || "").trim();
    if (/^https?:\/\//i.test(vid)) return vid;
    return "";
  }

  function getProductBrand(product) {
    return product?.brand || "MINI BLAZE";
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

  function findSizeStockColumn(product, size) {
    const rawSize = String(size || "").trim();
    const sizeKey = rawSize.toUpperCase();
    const directNames = [
      `stock_${sizeKey.toLowerCase()}`,
      `stock_${sizeKey}`,
      `${sizeKey.toLowerCase()}_stock`,
      `${sizeKey}_stock`,
      `qty_${sizeKey.toLowerCase()}`,
      `quantity_${sizeKey.toLowerCase()}`,
      `size_${sizeKey.toLowerCase()}`
    ];

    for (const col of directNames) {
      if (Object.prototype.hasOwnProperty.call(product || {}, col)) return col;
    }

    return null;
  }

  function getSizeStock(product, size) {
    const sizeKey = String(size || "").trim().toUpperCase();
    const obj = parseStockObject(product?.size_stock) || {};
  
    if (!sizeKey) {
      return Object.values(obj).reduce((sum, value) => {
        return sum + Math.max(0, Number(value) || 0);
      }, 0);
    }
  
    const value = obj[sizeKey] ?? obj[sizeKey.toLowerCase()] ?? obj[String(size || "").trim()];
    return Math.max(0, Number(value) || 0);
  }

  function hasSizeSpecificStock(product) {
    return !!parseStockObject(product?.size_stock);
  }

  function getTotalStock(product) {
    const obj = parseStockObject(product?.size_stock) || {};
    return Object.values(obj).reduce((sum, value) => {
      return sum + Math.max(0, Number(value) || 0);
    }, 0);
  }

  function isSizeInStock(product, size) {
    return getSizeStock(product, size) > 0;
  }

  function updateAddToCartState(product) {
    if (!addToCartBtn) return;
    const totalStock = getTotalStock(product);
    const selectedInStock = selectedSize ? isSizeInStock(product, selectedSize) : totalStock > 0;
    const disabled = totalStock <= 0 || !selectedInStock;

    addToCartBtn.disabled = disabled;
    addToCartBtn.classList.toggle("is-disabled", disabled);
    addToCartBtn.textContent = totalStock <= 0
      ? "Изчерпан продукт"
      : (!selectedInStock ? "Размерът е изчерпан" : "Добави в количката");
  }

  function getProductDetails(product) {
    const details = [];
    const sizes = getAvailableSizes(product);
    const autoSelectedSize =
      selectedSize ||
      sizes.find((size) => isSizeInStock(product, size)) ||
      sizes[0] ||
      "";
  
    const sizeLabel = String(autoSelectedSize || "").toUpperCase();
    const selectedStock = autoSelectedSize ? getSizeStock(product, autoSelectedSize) : getTotalStock(product);
  
    if (product?.description) details.push(product.description);
    if (product?.product_type) details.push(`Вид продукт: ${product.product_type}`);
    if (product?.subcategory) details.push(`Подкатегория: ${product.subcategory}`);
  
    if (sizeLabel) {
      details.push(`Наличност за ${sizeLabel}: ${selectedStock} бр.`);
    } else {
      details.push(`Обща наличност: ${selectedStock} бр.`);
    }
  
    return details.length ? details : ["Няма допълнително описание за този продукт."];
  }

  function getAvailableSizes(product) {
    return ["S", "M", "L", "XL"];
  }

  function setActiveThumb(button) {
    thumbsWrap?.querySelectorAll(".thumb").forEach((btn) => btn.classList.remove("is-active"));
    if (button) button.classList.add("is-active");
  }

  function resetVideoState() {
    if (!mainVideo) return;

    try {
      mainVideo.pause();
    } catch (_) {}

    mainVideo.removeAttribute("src");
    mainVideo.load();
    mainVideo.hidden = true;
    mainVideo.controls = false;
    mainVideo.currentTime = 0;
  }

  function showMainImage(src, altText = "Blaze продукт") {
    resetVideoState();

    if (mainImage) {
      mainImage.hidden = false;
      mainImage.src = src || FALLBACK_IMAGE;
      mainImage.alt = altText;
    }
  }

  function showMainVideo(src) {
    if (!src) return;

    if (mainImage) mainImage.hidden = true;

    if (mainVideo) {
      mainVideo.hidden = false;
      mainVideo.controls = false;
      mainVideo.src = src;
      mainVideo.play().catch(() => {});
    }
  }

  function renderThumbs(product) {
    if (!thumbsWrap) return;

    const image = getProductImage(product);
    const video = getProductVideo(product);
    const safeName = escapeHtml(getProductName(product));

    const imageThumb = `
      <button
        class="thumb is-active"
        data-type="image"
        data-src="${escapeHtml(image)}"
        aria-label="2D снимка"
        type="button"
      >
        <img src="${escapeHtml(image)}" alt="${safeName}">
      </button>
    `;

    const videoThumb = video
      ? `
        <button
          class="thumb"
          data-type="video"
          data-src="${escapeHtml(video)}"
          aria-label="3D модел"
          type="button"
        >
          <img src="${escapeHtml(image)}" alt="3D модел на ${safeName}">
          <span class="thumb-3d-badge">3D</span>
        </button>
      `
      : "";

    thumbsWrap.innerHTML = imageThumb + videoThumb;

    thumbsWrap.querySelectorAll(".thumb").forEach((btn) => {
      btn.addEventListener("click", () => {
        setActiveThumb(btn);

        if (btn.dataset.type === "video") {
          showMainVideo(btn.dataset.src);
        } else {
          showMainImage(btn.dataset.src || FALLBACK_IMAGE, getProductName(product));
        }
      });
    });
  }

  function renderDetails(product) {
    if (!detailsListEl) return;

    detailsListEl.innerHTML = getProductDetails(product)
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join("");
  }

  function renderSizes(product) {
    if (!sizeOptionsEl) return;

    const sizes = getAvailableSizes(product);
    const firstAvailableSize = sizes.find((size) => isSizeInStock(product, size));
    selectedSize = firstAvailableSize || null;

    sizeOptionsEl.innerHTML = sizes
      .map((size) => {
        const inStock = isSizeInStock(product, size);
        const stock = getSizeStock(product, size);
        const isActive = selectedSize === size;
        return `
          <button
            class="size-option ${isActive ? "is-active" : ""} ${!inStock ? "is-disabled" : ""}"
            data-size="${escapeHtml(size)}"
            type="button"
            ${!inStock ? 'disabled aria-disabled="true"' : ""}
            title="${inStock ? `Наличност: ${stock} бр.` : "Няма наличност"}"
          >
            ${escapeHtml(size)}
          </button>
        `;
      })
      .join("");

    sizeOptionsEl.querySelectorAll(".size-option:not(.is-disabled)").forEach((btn) => {
      btn.addEventListener("click", () => {
        sizeOptionsEl.querySelectorAll(".size-option").forEach((x) => x.classList.remove("is-active"));
        btn.classList.add("is-active");
        selectedSize = btn.dataset.size || null;
        renderPrice(currentProduct);
        renderDetails(currentProduct);
        updateAddToCartState(currentProduct);
      });
    });

    updateAddToCartState(product);
  }

  function renderPrice(product) {
    const currentPrice = getSelectedPrice(product);
    const oldPrice = Number(product?.old_price || 0);
    const hasOldPrice = oldPrice > currentPrice && oldPrice > 0;

    if (priceCurrentEl) priceCurrentEl.textContent = formatPrice(currentPrice);

    if (hasOldPrice) {
      if (priceOldEl) {
        priceOldEl.style.display = "";
        priceOldEl.textContent = formatPrice(oldPrice);
      }

      const discount = Math.round(((oldPrice - currentPrice) / oldPrice) * 100);

      if (discountEl) {
        discountEl.style.display = "";
        discountEl.textContent = `-${discount}%`;
      }
    } else {
      if (priceOldEl) priceOldEl.style.display = "none";
      if (discountEl) discountEl.style.display = "none";
    }
  }

  function renderBreadcrumb(product) {
    if (backCrumbEl) backCrumbEl.textContent = getProductName(product);
  }

  function renderProduct(product) {
    currentProduct = product;

    document.title = `Blaze Wear | ${getProductName(product)}`;

    if (brandEl) brandEl.textContent = getProductBrand(product);
    if (titleEl) titleEl.textContent = getProductName(product);

    showMainImage(getProductImage(product), getProductName(product));
    renderThumbs(product);
    renderSizes(product);
    renderDetails(product);
    renderPrice(product);
    updateAddToCartState(product);
    renderBreadcrumb(product);

    if (isShoesProduct(product)) {
      sizeChartClothes?.classList.remove("active");
      sizeChartShoes?.classList.add("active");
    } else {
      sizeChartShoes?.classList.remove("active");
      sizeChartClothes?.classList.add("active");
    }
  }

  function getRecoCardsPerPage() {
    if (window.innerWidth <= 480) return 1;
    if (window.innerWidth <= 768) return 2;
    if (window.innerWidth <= 1100) return 4;
    if (window.innerWidth <= 1400) return 5;
    return 6;
  }

  function getRecoTotalPages() {
    const totalCards = recoTrack ? recoTrack.querySelectorAll(".reco-card").length : 0;
    return Math.max(1, Math.ceil(totalCards / getRecoCardsPerPage()));
  }

  function updateRecoCarousel() {
    if (!recoTrack) return;

    const totalPages = getRecoTotalPages();

    if (recoPage > totalPages - 1) recoPage = totalPages - 1;
    if (recoPage < 0) recoPage = 0;

    const pageWidth = recoTrack.clientWidth;

    recoTrack.scrollTo({
      left: recoPage * pageWidth,
      behavior: "smooth"
    });

    if (recoDots) {
      recoDots.querySelectorAll(".reco-dot").forEach((dot, index) => {
        dot.classList.toggle("is-active", index === recoPage);
      });

      recoDots.style.display = totalPages <= 1 ? "none" : "flex";
    }

    if (recoPrev) {
      recoPrev.classList.toggle("is-hidden", recoPage === 0 || totalPages <= 1);
    }

    if (recoNext) {
      recoNext.classList.toggle("is-hidden", recoPage === totalPages - 1 || totalPages <= 1);
    }
  }

  function renderRecoDots() {
    if (!recoDots) return;

    const totalPages = getRecoTotalPages();
    recoDots.innerHTML = "";

    for (let i = 0; i < totalPages; i++) {
      const dot = document.createElement("button");
      dot.className = "reco-dot";
      dot.type = "button";
      dot.setAttribute("aria-label", `Страница ${i + 1}`);

      dot.addEventListener("click", () => {
        recoPage = i;
        updateRecoCarousel();
      });

      recoDots.appendChild(dot);
    }
  }

  function setupRecoCarousel() {
    recoPage = 0;

    requestAnimationFrame(() => {
      renderRecoDots();
      updateRecoCarousel();
    });
  }

  function addToCart(product) {
    if (!product || getTotalStock(product) <= 0 || (selectedSize && !isSizeInStock(product, selectedSize))) {
      updateAddToCartState(product);
      return;
    }
    document.dispatchEvent(new CustomEvent("cart:add", {
      detail: {
        id: String(product.id),
        name: getProductName(product),
        price: getSelectedPrice(product),
        img: getProductImage(product),
        qty: 1,
        size: selectedSize || ""
      }
    }));
  }

  function renderRecommendations(products, activeProduct) {
    if (!recoTrack) return;

    let items = products.filter((p) => String(p.id) !== String(activeProduct.id));
    const sortValue = recoSort?.value || "smart-random";

    if (sortValue === "price-asc") {
      items.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    } else if (sortValue === "price-desc") {
      items.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    } else if (sortValue === "name") {
      items.sort((a, b) => getProductName(a).localeCompare(getProductName(b), "bg"));
    } else {
      const sameSubcategory = items.filter((p) => normalize(p.subcategory) === normalize(activeProduct.subcategory));
      const sameType = items.filter((p) => normalize(p.product_type) === normalize(activeProduct.product_type) && !sameSubcategory.includes(p));
      const rest = items.filter((p) => !sameSubcategory.includes(p) && !sameType.includes(p));

      items = [...sameSubcategory, ...sameType, ...rest];
    }

    items = items.slice(0, 12);

    recoTrack.innerHTML = items.map((product) => `
      <article class="kids-product-card reco-card">
        <a href="productKids.html?id=${encodeURIComponent(product.id)}" class="kids-product-thumb">
          <img src="${escapeHtml(getProductImage(product))}" alt="${escapeHtml(getProductName(product))}">
        </a>
        <div class="kids-product-meta">
          <h3>${escapeHtml(getProductName(product))}</h3>
          <div class="kids-product-price">${formatPrice(product.price)}</div>
        </div>
      </article>
    `).join("");

    setupRecoCarousel();
  }

  async function loadProductFromSupabase(id) {
    if (!supabase || !id) return null;

    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      console.error("Грешка при зареждане на продукта:", error);
      return null;
    }

    return data || null;
  }

  async function loadAllKidsProducts() {
    if (!supabase) return [];

    const { data, error } = await supabase
      .from("products")
      .select("*")
      .or("category.eq.kids,audience.eq.kids")
      .order("id", { ascending: true });

    if (error) {
      console.error("Грешка при зареждане на детските продукти:", error);
      return [];
    }

    return data || [];
  }

  function showNotFound() {
    if (titleEl) titleEl.textContent = "Продуктът не е намерен";
    if (brandEl) brandEl.textContent = "MINI BLAZE";
    if (priceCurrentEl) priceCurrentEl.textContent = "€0.00";
    if (detailsListEl) detailsListEl.innerHTML = "<li>Няма намерен продукт с този id.</li>";
    if (sizeOptionsEl) sizeOptionsEl.innerHTML = "";
    if (addToCartBtn) addToCartBtn.disabled = true;

    showMainImage(FALLBACK_IMAGE, "Продуктът не е намерен");

    if (backCrumbEl) backCrumbEl.textContent = "Липсващ продукт";
    if (recoTrack) recoTrack.innerHTML = "";
    if (recoDots) recoDots.innerHTML = "";

    if (thumbsWrap) {
      thumbsWrap.innerHTML = `
        <button class="thumb is-active" data-type="image" data-src="${escapeHtml(FALLBACK_IMAGE)}" aria-label="2D снимка" type="button">
          <img src="${escapeHtml(FALLBACK_IMAGE)}" alt="Липсващ продукт">
        </button>
      `;
    }
  }

  addToCartBtn?.addEventListener("click", () => {
    if (!currentProduct) return;
    addToCart(currentProduct);
  });

  recoSort?.addEventListener("change", () => {
    if (currentProduct) {
      renderRecommendations(allKidsProducts, currentProduct);
    }
  });

  recoPrev?.addEventListener("click", () => {
    if (recoPage > 0) {
      recoPage--;
      updateRecoCarousel();
    }
  });

  recoNext?.addEventListener("click", () => {
    if (recoPage < getRecoTotalPages() - 1) {
      recoPage++;
      updateRecoCarousel();
    }
  });

  window.addEventListener("resize", () => {
    renderRecoDots();
    updateRecoCarousel();
  });

  sizeChartLink?.addEventListener("click", (e) => {
    e.preventDefault();
    if (sizeModal) sizeModal.setAttribute("aria-hidden", "false");
  });

  sizeModalClose?.addEventListener("click", () => {
    if (sizeModal) sizeModal.setAttribute("aria-hidden", "true");
  });

  sizeModalBackdrop?.addEventListener("click", () => {
    if (sizeModal) sizeModal.setAttribute("aria-hidden", "true");
  });

  if (!productId) {
    showNotFound();
    return;
  }

  const product = await loadProductFromSupabase(productId);
  allKidsProducts = await loadAllKidsProducts();

  if (!product) {
    showNotFound();
    return;
  }

  renderProduct(product);
  renderRecommendations(allKidsProducts, product);
});