// cart.js — BlazeWear cart + payment + stock update
document.addEventListener('DOMContentLoaded', function () {
  try {
    var panel = document.getElementById('cartPanel');
    var cartContents = document.getElementById('cartContents');
    var cartTotalEl = document.getElementById('cartTotal');
    var cartClose = document.getElementById('cartClose');
    var openFloating = document.getElementById('openCartFloating');
    var headerCartBtn = document.getElementById('cartOpenBtn') || document.querySelector('.icon-btn[aria-label="cart"]');

    if (!panel) {
      console.warn('cart.js: #cartPanel липсва в DOM');
      return;
    }

    if (!cartContents) {
      cartContents = document.createElement('div');
      cartContents.id = 'cartContents';
      panel.insertBefore(cartContents, panel.querySelector('.cart-footer') || null);
    }

    if (!cartTotalEl) {
      var t = panel.querySelector('#cartTotal');
      if (!t) {
        t = document.createElement('strong');
        t.id = 'cartTotal';
        var footer = panel.querySelector('.cart-footer');
        if (footer) footer.insertBefore(t, footer.firstChild);
      }
      cartTotalEl = t;
    }

    var cart = {};
    var appliedCoupon = null;

    try {
      appliedCoupon = JSON.parse(localStorage.getItem('bw_coupon') || 'null');
    } catch (_) {
      appliedCoupon = null;
    }

    function getCartSubtotal() {
      var subtotal = 0;
      Object.keys(cart).forEach(function (id) {
        var it = cart[id];
        subtotal += (Number(it.price) || 0) * (Number(it.qty) || 0);
      });
      return subtotal;
    }

    function getCouponDiscount(subtotal) {
      if (!appliedCoupon || !appliedCoupon.discount_percent) return 0;
      return subtotal * (Number(appliedCoupon.discount_percent) || 0) / 100;
    }

    function getCartFinalTotal() {
      var subtotal = getCartSubtotal();
      return Math.max(0, subtotal - getCouponDiscount(subtotal));
    }

    function saveCoupon() {
      if (appliedCoupon) localStorage.setItem('bw_coupon', JSON.stringify(appliedCoupon));
      else localStorage.removeItem('bw_coupon');
    }

    function ensureCouponUi() {
      if (document.getElementById('cartCouponBox')) return;
      var footer = panel.querySelector('.cart-footer');
      if (!footer) return;

      var box = document.createElement('div');
      box.id = 'cartCouponBox';
      box.className = 'cart-coupon-box';
      box.innerHTML = ''
        + '<div class="cart-coupon-row">'
          + '<input id="cartCouponInput" type="text" placeholder="Код за отстъпка">'
          + '<button id="cartCouponApply" type="button">Приложи</button>'
        + '</div>'
        + '<div id="cartCouponMsg" class="cart-coupon-msg"></div>';
      footer.parentNode.insertBefore(box, footer);

      document.getElementById('cartCouponApply')?.addEventListener('click', applyCouponCode);
    }

    async function applyCouponCode() {
      var supabase = window.sb || window.supabaseClient;
      var input = document.getElementById('cartCouponInput');
      var msg = document.getElementById('cartCouponMsg');
      var code = String(input?.value || '').trim().toUpperCase();

      if (!code) {
        if (msg) msg.innerText = 'Въведете код за отстъпка.';
        return;
      }

      if (!supabase) {
        if (msg) msg.innerText = 'Supabase не е зареден.';
        return;
      }

      var res = await supabase
        .from('coupons')
        .select('code, discount_percent, active')
        .eq('code', code)
        .eq('active', true)
        .maybeSingle();

      if (res.error || !res.data) {
        appliedCoupon = null;
        saveCoupon();
        if (msg) msg.innerText = 'Невалиден или неактивен купон.';
        renderCart();
        return;
      }

      appliedCoupon = res.data;
      saveCoupon();
      if (msg) msg.innerText = 'Купонът е приложен: -' + res.data.discount_percent + '%';
      renderCart();
    }


    function formatPrice(n) {
      var num = Number(n) || 0;
      return '€' + num.toFixed(2);
    }

    function safeImgData(uri) {
      if (!uri) {
        return 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"></svg>';
      }
      return uri;
    }

    function escapeHtml(str) {
      if (!str) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function flashCartButton() {
      var btn = headerCartBtn || document.getElementById('cartOpenBtn');
      if (!btn) return;

      btn.classList.remove('cart-flash');
      void btn.offsetWidth;
      btn.classList.add('cart-flash');

      setTimeout(function () {
        btn.classList.remove('cart-flash');
      }, 900);
    }

    function renderCart() {
      ensureCouponUi();
      cartContents.innerHTML = '';
      var ids = Object.keys(cart);

      if (ids.length === 0) {
        var p = document.createElement('p');
        p.className = 'cart-empty';
        p.innerText = 'В момента количката е празна';
        cartContents.appendChild(p);

        var oldDiscount = document.getElementById('cartDiscountLine');
        if (oldDiscount) oldDiscount.remove();
        if (cartTotalEl) cartTotalEl.innerText = formatPrice(0);
        updateBadge();
        return;
      }

      var total = 0;

      ids.forEach(function (id) {
        var it = cart[id];
        total += (Number(it.price) || 0) * (Number(it.qty) || 0);

        var item = document.createElement('div');
        item.className = 'cart-item';
        var imgSrc = safeImgData(it.img);

        item.innerHTML = ''
          + '<img src="' + imgSrc + '" alt="">'
          + '<div class="meta">'
            + '<h4>' + escapeHtml(it.name) + '</h4>'
            + (it.size ? '<div class="cart-size">Размер: ' + escapeHtml(it.size) + '</div>' : '')
            + '<div class="price">' + formatPrice(it.price) + '</div>'
            + '<div class="qty-controls">'
              + '<button class="dec" data-id="' + id + '">-</button>'
              + '<span class="qty">' + it.qty + '</span>'
              + '<button class="inc" data-id="' + id + '">+</button>'
            + '</div>'
          + '</div>'
          + '<button class="remove-item" data-id="' + id + '" title="Премахни">🗑</button>';

        cartContents.appendChild(item);
      });

      var subtotal = total;
      var discount = getCouponDiscount(subtotal);
      var finalTotal = Math.max(0, subtotal - discount);

      var footer = panel.querySelector('.cart-footer');
      var oldDiscount = document.getElementById('cartDiscountLine');
      if (oldDiscount) oldDiscount.remove();
      if (footer && appliedCoupon && discount > 0) {
        var d = document.createElement('div');
        d.id = 'cartDiscountLine';
        d.className = 'cart-discount-line';
        d.innerText = 'Купон ' + appliedCoupon.code + ': -' + formatPrice(discount);
        footer.insertBefore(d, footer.firstChild);
      }

      if (cartTotalEl) cartTotalEl.innerText = formatPrice(finalTotal);

      cartContents.querySelectorAll('.inc').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.dataset.id;
          if (cart[id]) {
            cart[id].qty++;
            saveCartToLocalStorage();
            renderCart();
          }
        });
      });

      cartContents.querySelectorAll('.dec').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.dataset.id;
          if (!cart[id]) return;

          if (cart[id].qty > 1) cart[id].qty--;
          else delete cart[id];

          saveCartToLocalStorage();
          renderCart();
        });
      });

      cartContents.querySelectorAll('.remove-item').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.dataset.id;
          if (cart[id]) {
            delete cart[id];
            saveCartToLocalStorage();
            renderCart();
          }
        });
      });

      updateBadge();
    }

    function saveCartToLocalStorage() {
      try {
        localStorage.setItem('cart', JSON.stringify(cart));
      } catch (e) {
        console.warn('cart.js: не мога да запаза в localStorage', e);
      }
    }

    function loadCartFromLocalStorage() {
      try {
        var saved = localStorage.getItem('cart');
        if (saved) cart = JSON.parse(saved);
      } catch (e) {
        console.warn('cart.js: не мога да заредя от localStorage', e);
      }
    }

    function updateBadge() {
      var badge = document.getElementById('cartBadge');
      if (!badge) return;

      var count = 0;
      Object.keys(cart).forEach(function (id) {
        var it = cart[id];
        if (it && it.qty) count += Number(it.qty) || 0;
      });

      if (count > 0) {
        badge.textContent = count;
        badge.classList.remove('is-hidden');
      } else {
        badge.textContent = '';
        badge.classList.add('is-hidden');
      }
    }

    function openPanel() {
      panel.classList.add('open');
      panel.setAttribute('aria-hidden', 'false');
      try { panel.style.right = '0px'; } catch (e) {}
    }

    function closePanel() {
      panel.classList.remove('open');
      panel.setAttribute('aria-hidden', 'true');
      try { panel.style.right = '-420px'; } catch (e) {}
    }

    function parseStockObject(value) {
      if (!value) return null;
      if (typeof value === 'object') return value;
      if (typeof value === 'string') {
        try {
          var parsed = JSON.parse(value);
          return parsed && typeof parsed === 'object' ? parsed : null;
        } catch (_) {
          return null;
        }
      }
      return null;
    }

    function findSizeStockColumn(product, size) {
      var sizeKey = String(size || '').trim().toUpperCase();
      if (!sizeKey) return null;

      var names = [
        'stock_' + sizeKey.toLowerCase(),
        'stock_' + sizeKey,
        sizeKey.toLowerCase() + '_stock',
        sizeKey + '_stock',
        'qty_' + sizeKey.toLowerCase(),
        'quantity_' + sizeKey.toLowerCase(),
        'size_' + sizeKey.toLowerCase()
      ];

      for (var i = 0; i < names.length; i++) {
        if (Object.prototype.hasOwnProperty.call(product || {}, names[i])) return names[i];
      }

      return null;
    }

    function getSizeStockUpdate(product, size, qtyToBuy) {
      var sizeKey = String(size || '').trim().toUpperCase();

      if (!sizeKey) {
        throw new Error('Моля избери размер преди поръчка.');
      }

      // ВАЖНО:
      // Вече НЕ намаляваме общ stock.
      // Намаляваме само конкретния размер в products.size_stock.
      var sizeStock = parseStockObject(product.size_stock) || {};
      var key = null;

      if (Object.prototype.hasOwnProperty.call(sizeStock, sizeKey)) {
        key = sizeKey;
      } else if (Object.prototype.hasOwnProperty.call(sizeStock, sizeKey.toLowerCase())) {
        key = sizeKey.toLowerCase();
      } else {
        // Ако размерът липсва в JSON-а, приемаме 0 наличност.
        key = sizeKey;
        sizeStock[key] = 0;
      }

      var current = Number(sizeStock[key]) || 0;

      if (current < qtyToBuy) {
        throw new Error(
          'Няма достатъчна наличност за размер ' +
          sizeKey +
          ' на: ' +
          (product.name || 'продукт') +
          '. Налични: ' +
          current +
          ' бр.'
        );
      }

      var updatedSizeStock = Object.assign({}, sizeStock);
      updatedSizeStock[key] = current - qtyToBuy;

      return {
        size_stock: updatedSizeStock
      };
    }

    async function updateProductsStock(items) {
  var supabase = window.sb || window.supabaseClient;
  if (!supabase) throw new Error('Supabase не е зареден.');

  for (var i = 0; i < items.length; i++) {
    var it = items[i];
    var qtyToBuy = Number(it.qty) || 1;

    var productRes = await supabase
      .from('products')
      .select('*')
      .eq('id', it.productId || it.id)
      .single();

    if (productRes.error) {
      console.error('Product check error:', productRes.error);
      throw new Error('Не може да се провери наличността за: ' + (it.name || 'продукт'));
    }

    var product = productRes.data || {};
    var updateObj = getSizeStockUpdate(product, it.size || '', qtyToBuy);

    var updateRes = await supabase
      .from('products')
      .update(updateObj)
      .eq('id', it.productId || it.id);

    if (updateRes.error) {
      console.error('Stock update error:', updateRes.error);
      throw new Error('Грешка при обновяване на наличността.');
    }
  }
}

    if (headerCartBtn) {
      headerCartBtn.addEventListener('click', function (e) {
        e.preventDefault();
        openPanel();
      });
    }

    if (openFloating) {
      openFloating.addEventListener('click', function (e) {
        e.preventDefault();
        openPanel();
      });
    }

    if (cartClose) {
      cartClose.addEventListener('click', function (e) {
        e.preventDefault();
        closePanel();
      });
    }

    var checkoutBtn = document.getElementById('checkoutBtn');
    if (checkoutBtn) {
      checkoutBtn.addEventListener('click', function (e) {
        var hasModal = document.getElementById('paymentModal');
        if (hasModal) return;

        e.preventDefault();

        if (!Object.keys(cart).length) {
          flashCartButton();
          return;
        }

        window.dispatchEvent(new CustomEvent('bw:order:success', {
          detail: { paymentMethod: 'cash-or-manual' }
        }));
      });
    }

    document.addEventListener('cart:add', function (e) {
      var detail = e.detail;
      if (!detail) return;

      var productId = String(detail.id);
      var size = detail.size || '';
      var id = size ? productId + '::' + size : productId;
      var name = detail.name;
      var price = parseFloat(detail.price) || 0;
      var img = detail.img || '';
      var qty = Number(detail.qty) || 1;

      if (!cart[id]) {
        cart[id] = { id: id, productId: productId, name: name, price: price, img: img, qty: qty, size: size };
      } else {
        cart[id].qty += qty;
      }

      saveCartToLocalStorage();
      renderCart();
      flashCartButton();
    });

    loadCartFromLocalStorage();
    renderCart();
    updateBadge();
    document.body.classList.remove('cart-loading');

    window.addEventListener('bw:order:success', async function () {
      try {
        var supabase = window.sb || window.supabaseClient;

        if (!supabase) {
          console.error('Supabase не е зареден.');
          return;
        }

        var authRes = await supabase.auth.getUser();
        var user = authRes && authRes.data ? authRes.data.user : null;

        if (!user) {
          window.location.href = 'login.html';
          return;
        }

        var saved = localStorage.getItem('cart');
        var cartData = saved ? JSON.parse(saved) : {};
        var items = Object.values(cartData);

        if (!items.length) {
          flashCartButton();
          return;
        }

        await updateProductsStock(items);

        var subtotal = 0;
        items.forEach(function (it) {
          subtotal += (Number(it.price) || 0) * (Number(it.qty) || 0);
        });
        var total = Math.max(0, subtotal - getCouponDiscount(subtotal));

        var orderRes = await supabase
          .from('orders')
          .insert([
            {
              user_id: user.id,
              total_price: total,
              status: 'pending'
            }
          ])
          .select()
          .single();

        var order = orderRes.data;
        var orderError = orderRes.error;

        if (orderError) {
          console.error(orderError);
          return;
        }

        var orderItems = items.map(function (it) {
          return {
            order_id: order.id,
            product_id: it.productId || it.id,
            quantity: Number(it.qty) || 1,
            price: Number(it.price) || 0
          };
        });

        var itemsRes = await supabase
          .from('order_items')
          .insert(orderItems);

        if (itemsRes.error) {
          console.error(itemsRes.error);
          return;
        }
       try {
  console.log('Sending order email...');

  var emailRes = await supabase.functions.invoke('send-order-email', {
    body: {
      order: order,
      items: items,
      total: total,
      userEmail: user.email
    }
  });

  console.log('Email response:', emailRes);

  if (emailRes.error) {
    console.error('Email error:', emailRes.error);
  }
} catch (emailErr) {
  console.error('Email invoke failed:', emailErr);
}
        cart = {};
        appliedCoupon = null;
        saveCoupon();
        saveCartToLocalStorage();
        renderCart();
        updateBadge();
        closePanel();

        window.dispatchEvent(new CustomEvent('bw:cart:cleared'));

      } catch (e) {
        console.error(e);

        var pmMessage = document.getElementById('pmMessage');
        if (pmMessage) {
          pmMessage.innerText = e.message || 'Нещо се обърка.';
          pmMessage.classList.remove('pm-success');
        }
      }
    });

  } catch (err) {
    console.error('cart.js error:', err);
  }
});


// ==========================
// PAYMENT MODAL
// ==========================
document.addEventListener('DOMContentLoaded', function () {
  var modal = document.getElementById('paymentModal');
  if (!modal) return;

  var openButtons = document.querySelectorAll('#checkoutBtn');
  var closeBtns = modal.querySelectorAll('.pm-close, .payment-modal-backdrop');
  var form = document.getElementById('paymentForm');
  var pmethod = document.getElementById('pmethod');
  var cardNumber = document.getElementById('cardNumber');
  var expMonth = document.getElementById('expMonth');
  var expYear = document.getElementById('expYear');
  var cardCvc = document.getElementById('cardCvc');
  var saveBtn = document.getElementById('saveCardBtn');
  var msg = document.getElementById('pmMessage');

  var savedWrapper = document.getElementById('pmSavedWrapper');
  var savedLabel = document.getElementById('pmSavedLabel');
  var useSavedBtn = document.getElementById('useSavedCardBtn');

  var suppressResetOnMethodChange = false;

  (function populateExpirySelects() {
    if (expMonth && expMonth.options.length === 1) {
      for (var m = 1; m <= 12; m++) {
        var mm = (m < 10 ? '0' : '') + m;
        var optM = document.createElement('option');
        optM.value = mm;
        optM.textContent = mm;
        expMonth.appendChild(optM);
      }
    }

    if (expYear && expYear.options.length === 1) {
      var now = new Date();
      var year = now.getFullYear();
      for (var i = 0; i < 12; i++) {
        var y = year + i;
        var optY = document.createElement('option');
        optY.value = String(y);
        optY.textContent = y;
        expYear.appendChild(optY);
      }
    }
  })();

  function setCvcRules() {
    if (!cardCvc || !pmethod) return;
    var method = (pmethod.value || '').toLowerCase();

    if (method === 'amex' || method === 'american express') {
      cardCvc.maxLength = 4;
      cardCvc.placeholder = '1234';
    } else {
      cardCvc.maxLength = 3;
      cardCvc.placeholder = '123';
    }
  }

  function resetCardFields() {
    if (pmethod) pmethod.value = '';
    if (cardNumber) cardNumber.value = '';
    if (expMonth) expMonth.value = '';
    if (expYear) expYear.value = '';
    if (cardCvc) cardCvc.value = '';
  }

  function openModal() {
    modal.setAttribute('aria-hidden', 'false');
    modal.style.display = 'block';
    clearValidation();
    setCvcRules();
    updateSavedUi();
    if (pmethod) pmethod.focus();
  }

  function closeModal() {
    modal.setAttribute('aria-hidden', 'true');
    modal.style.display = 'none';
    clearValidation();
  }

  openButtons.forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.preventDefault();

      try {
        var saved = localStorage.getItem('cart');
        var cartData = saved ? JSON.parse(saved) : {};

        if (!Object.keys(cartData).length) {
          var cartBtn = document.getElementById('cartOpenBtn');
          if (cartBtn) {
            cartBtn.classList.remove('cart-flash');
            void cartBtn.offsetWidth;
            cartBtn.classList.add('cart-flash');
          }
          return;
        }
      } catch (e) {}

      openModal();
    });
  });

  closeBtns.forEach(function (c) {
    c.addEventListener('click', function () {
      if (c.dataset && c.dataset.close === 'true') {
        closeModal();
        return;
      }

      if (c.classList.contains('pm-close')) {
        closeModal();
      }
    });
  });

  function clearValidation() {
    [pmethod, cardNumber, expMonth, expYear, cardCvc].forEach(function (el) {
      if (!el) return;
      el.classList.remove('invalid');
    });

    if (msg) {
      msg.innerText = '';
      msg.classList.remove('pm-success');
    }
  }

  if (expMonth) {
    expMonth.addEventListener('change', function () {
      if (msg) msg.innerText = '';
      if (expMonth) expMonth.classList.remove('invalid');
      if (expYear) expYear.classList.remove('invalid');
    });
  }

  if (expYear) {
    expYear.addEventListener('change', function () {
      if (msg) msg.innerText = '';
      if (expMonth) expMonth.classList.remove('invalid');
      if (expYear) expYear.classList.remove('invalid');
    });
  }

  function validateAll() {
    clearValidation();
    var ok = true;

    if (!pmethod || !pmethod.value) {
      if (pmethod) pmethod.classList.add('invalid');
      ok = false;
    }

      var isSavedCard = cardNumber && cardNumber.dataset.savedCard === 'true';
      var num = cardNumber ? cardNumber.value.replace(/\s+/g, '') : '';

      if (!isSavedCard && !/^\d{16}$/.test(num)) {
      if (cardNumber) cardNumber.classList.add('invalid');
      ok = false;
    }

    if (!expMonth || !expYear || !expMonth.value || !expYear.value) {
      if (expMonth) expMonth.classList.add('invalid');
      if (expYear) expYear.classList.add('invalid');
      ok = false;
    } else {
      var mm = parseInt(expMonth.value, 10);
      var yy = parseInt(expYear.value.slice(-2), 10);

      var now = new Date();
      var thisYY = parseInt(String(now.getFullYear()).slice(-2), 10);
      var thisMM = now.getMonth() + 1;

      if (yy < thisYY || (yy === thisYY && mm <= thisMM)) {
        if (expMonth) expMonth.classList.add('invalid');
        if (expYear) expYear.classList.add('invalid');
        if (msg) {
          msg.innerText = 'Датата трябва да е в бъдещето';
          msg.classList.remove('pm-success');
        }
        ok = false;
      }
    }

    var method = (pmethod && pmethod.value) ? pmethod.value.toLowerCase() : '';
    var cvcVal = cardCvc ? cardCvc.value.replace(/\s+/g, '') : '';

    if (method === 'amex') {
      if (!/^\d{4}$/.test(cvcVal)) {
        if (cardCvc) cardCvc.classList.add('invalid');
        ok = false;
      }
    } else {
      if (!/^\d{3}$/.test(cvcVal)) {
        if (cardCvc) cardCvc.classList.add('invalid');
        ok = false;
      }
    }

    try {
      var saved = JSON.parse(localStorage.getItem('bw_saved_card'));
      if (saved && saved.cvc) {
        var enteredNumber = cardNumber ? cardNumber.value.replace(/\s+/g, '') : '';
        if (pmethod && pmethod.value === saved.method && enteredNumber === saved.number) {
          if (cardCvc && cardCvc.value !== saved.cvc) {
            cardCvc.classList.add('invalid');
            if (msg) {
              msg.innerText = 'Грешно CVC за запазената карта.';
              msg.classList.remove('pm-success');
            }
            ok = false;
          }
        }
      }
    } catch (e) {}

    return ok;
  }

  function setCardNumberFormatted(raw) {
    if (!cardNumber) return;
    var v = String(raw || '').replace(/\D/g, '').slice(0, 16);
    var groups = [];
    for (var i = 0; i < v.length; i += 4) groups.push(v.slice(i, i + 4));
    cardNumber.value = groups.join(' ');
  }

  if (cardNumber) {
    cardNumber.addEventListener('input', function () {
      setCardNumberFormatted(cardNumber.value);
    });
  }

  if (pmethod) {
    pmethod.addEventListener('change', function () {
      setCvcRules();
      if (!suppressResetOnMethodChange) {
        if (cardNumber) cardNumber.value = '';
        if (expMonth) expMonth.value = '';
        if (expYear) expYear.value = '';
        if (cardCvc) cardCvc.value = '';
        clearValidation();
      }
    });
  }

  if (cardCvc) {
    cardCvc.addEventListener('input', function () {
      cardCvc.value = cardCvc.value.replace(/\D/g, '').slice(0, cardCvc.maxLength || 4);
    });
  }

  async function updateSavedUi() {
  var supabase = window.sb || window.supabaseClient;

  if (!supabase) {
    if (savedWrapper) savedWrapper.style.display = 'none';
    return;
  }

  var authRes = await supabase.auth.getUser();
  var user = authRes && authRes.data ? authRes.data.user : null;

  if (!user) {
    if (savedWrapper) savedWrapper.style.display = 'none';
    return;
  }

  var res = await supabase
    .from('payment_methods')
    .select('id, type, first4, last4, card_last4, card_holder, expiry, full_number, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (res.error || !res.data) {
    if (savedWrapper) savedWrapper.style.display = 'none';
    return;
  }

  var card = res.data;
  var first4 = card.first4 || '****';
  var last4 = card.last4 || card.card_last4 || '****';
  var masked = first4 + ' **** **** ' + last4;
  var fullNumber = card.full_number || '';

  if (savedWrapper) savedWrapper.style.display = 'flex';
  if (savedLabel) savedLabel.innerText = 'Запазена карта: ' + masked;

  if (useSavedBtn) {
    useSavedBtn.onclick = function () {
      suppressResetOnMethodChange = true;

      if (pmethod) pmethod.value = card.type || 'visa';
      setCvcRules();

      suppressResetOnMethodChange = false;

      if (cardNumber) {
        cardNumber.dataset.savedCard = 'true';
        cardNumber.dataset.cardId = card.id;
        cardNumber.readOnly = true;

        if (fullNumber) {
          setCardNumberFormatted(fullNumber);
        } else {
          cardNumber.value = masked;
        }
      }

      if (card.expiry && expMonth && expYear) {
        var parts = String(card.expiry).split('/');

        if (parts.length === 2) {
          expMonth.value = parts[0];

          for (var i = 0; i < expYear.options.length; i++) {
            var opt = expYear.options[i];

            if (opt.value && opt.value.slice(-2) === parts[1]) {
              expYear.value = opt.value;
              break;
            }
          }
        }
      }

      if (cardCvc) {
        cardCvc.value = '';
        cardCvc.focus();
      }

      clearValidation();
    };
  }
}

  if (saveBtn) {
    saveBtn.addEventListener('click', async function (e) {
      e.preventDefault();

      if (!validateAll()) {
        if (msg && !msg.innerText) {
          msg.innerText = 'Попълнете правилно полетата преди запис.';
          msg.classList.remove('pm-success');
        }
        return;
      }

      var numRaw = cardNumber.value.replace(/\s+/g, '');
      var expStr = (expMonth.value || '').padStart(2, '0') + '/' + String(expYear.value || '').slice(-2);

      var saved = {
        method: pmethod.value,
        masked: '•••• ' + numRaw.slice(-4),
        number: numRaw,
        exp: expStr,
        cvc: cardCvc.value
      };

      try {
        localStorage.setItem('bw_saved_card', JSON.stringify(saved));

        var supabase = window.sb || window.supabaseClient;
        if (supabase) {
          var authRes = await supabase.auth.getUser();
          var user = authRes && authRes.data ? authRes.data.user : null;
          if (user) {
            await supabase.from('payment_methods').insert({
  user_id: user.id,
  type: saved.method,
  first4: numRaw.slice(0, 4),
  last4: numRaw.slice(-4),
  full_number: numRaw,
  expiry: saved.exp
});
          }
        }

        if (msg) {
          msg.innerText = 'Картата е запазена в профила.';
          msg.classList.add('pm-success');
        }
        updateSavedUi();
      } catch (err) {
        if (msg) {
          msg.innerText = 'Неуспешно записване.';
          msg.classList.remove('pm-success');
        }
      }
    });
  }

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();

      if (!validateAll()) {
        if (msg && !msg.innerText) {
          msg.innerText = 'Моля попълнете всички полета правилно.';
          msg.classList.remove('pm-success');
        }
        return;
      }

      if (msg) {
        msg.innerText = 'Обработване на поръчката...';
        msg.classList.add('pm-success');
      }

      try {
        var ev = new CustomEvent('bw:order:success', {
          detail: { savedCard: !!localStorage.getItem('bw_saved_card') }
        });
        window.dispatchEvent(ev);
      } catch (e) {}

      setTimeout(function () {
        resetCardFields();
        clearValidation();
        closeModal();
      }, 900);
    });
  }

  window.addEventListener('bw:cart:cleared', function () {
    resetCardFields();
    clearValidation();
  });

  updateSavedUi();
});