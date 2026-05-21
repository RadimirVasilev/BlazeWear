window.blazeProductsReady = (async () => {
  const sb = window.sb || window.supabaseClient;

  if (!sb) {
    console.error("supabase-products.js: window.sb not found.");
    window.BLAZE_PRODUCTS = [];
    return false;
  }

  try {
    const { data, error } = await sb
      .from("products")
      .select(`
        id,
        name,
        description,
        price,
        image_url,
        category,
        audience,
        product_type,
        main_category,
        subcategory,
        stock
      `)
      .order("id", { ascending: true });

    if (error) {
      console.error("supabase-products.js fetch error:", error);
      window.BLAZE_PRODUCTS = [];
      return false;
    }

    window.BLAZE_PRODUCTS = (data || []).map((row) => ({
      id: row.id,
      name: row.name || "",
      description: row.description || "",
      price: Number(row.price || 0),
      image_url: row.image_url || "",
      category: row.category || "",
      audience: row.audience || row.category || "",
      product_type: row.product_type || "",
      main_category: row.main_category || "",
      subcategory: row.subcategory || "",
      stock: Number(row.stock || 0)
    }));

    return true;
  } catch (err) {
    console.error("supabase-products.js unexpected error:", err);
    window.BLAZE_PRODUCTS = [];
    return false;
  }
})();