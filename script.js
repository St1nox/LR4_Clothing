(function () {
'use strict';
var searchInput = document.getElementById('search');
var filtersEl = document.getElementById('filters');
var chips = Array.prototype.slice.call(filtersEl.querySelectorAll('.chip'));
var grid = document.getElementById('grid');
var cards = Array.prototype.slice.call(grid.querySelectorAll('.card'));
var noResults = document.getElementById('noResults');
var resetBtn = document.getElementById('resetFilters');
var favCountEl = document.getElementById('favCount');
var cartCountEl = document.getElementById('cartCount');
var cartBtn = document.getElementById('cartBtn');
var cart = document.getElementById('cart');
var cartOverlay = document.getElementById('cartOverlay');
var cartClose = document.getElementById('cartClose');
var cartItemsEl = document.getElementById('cartItems');
var cartTotalEl = document.getElementById('cartTotal');
var cartClear = document.getElementById('cartClear');
var qvOverlay = document.getElementById('qvOverlay');
var quickView = document.getElementById('quickView');
var qvClose = document.getElementById('qvClose');
var qvTitle = document.getElementById('qvTitle');
var qvCategory = document.getElementById('qvCategory');
var qvVariant = document.getElementById('qvVariant');
var qvPrice = document.getElementById('qvPrice');
var qvSizes = document.getElementById('qvSizes');
var qvHint = document.getElementById('qvHint');
var qvAdd = document.getElementById('qvAdd');
var qvArt = document.getElementById('qvArt');
var toastEl = document.getElementById('toast');
var body = document.body;

var state = { category: 'all', query: '' };
var favorites = [];
var cartData = [];
var currentId = null;
var selectedSize = null;
var toastTimer = null;

function priceText(p) {
  return new Intl.NumberFormat('ru-RU').format(p) + ' ₽';
}
function getCard(id) {
  return grid.querySelector('.card[data-id="' + id + '"]');
}
function readProduct(card) {
  return {
    id: card.getAttribute('data-id'),
    name: card.getAttribute('data-name'),
    category: card.getAttribute('data-category'),
    price: parseInt(card.getAttribute('data-price'), 10),
    variant: card.getAttribute('data-variant'),
    sizes: card.getAttribute('data-sizes').split(',')
  };
}
function inFavorites(id) {
  return favorites.indexOf(id) !== -1;
}

/* ---- отрисовка каталога: поиск + фильтр + пустое состояние ---- */
function cardMatches(card) {
  var p = readProduct(card);
  if (state.category === 'favs') {
    if (!inFavorites(p.id)) return false;
  } else if (state.category !== 'all' && p.category !== state.category) {
    return false;
  }
  if (state.query) {
    var q = state.query.toLowerCase();
    var hay = (p.name + ' ' + p.variant + ' ' + p.category).toLowerCase();
    if (hay.indexOf(q) === -1) return false;
  }
  return true;
}
function render() {
  var visible = 0;
  cards.forEach(function (card) {
    var ok = cardMatches(card);
    card.hidden = !ok;
    if (ok) visible++;
  });
  noResults.hidden = visible > 0;
  chips.forEach(function (ch) {
    ch.classList.toggle('active', ch.getAttribute('data-filter') === state.category);
  });
}

/* ---- поиск и фильтры ---- */
searchInput.addEventListener('input', function () {
  state.query = searchInput.value.trim();
  render();
});
chips.forEach(function (ch) {
  ch.addEventListener('click', function () {
    state.category = ch.getAttribute('data-filter');
    render();
  });
});
resetBtn.addEventListener('click', function () {
  state.query = '';
  searchInput.value = '';
  state.category = 'all';
  render();
  searchInput.focus();
  showToast('Фильтры сброшены — показан весь каталог');
});

/* ---- избранное ---- */
function updateFavCount() {
  favCountEl.textContent = favorites.length;
}
function toggleFav(id, btn) {
  var i = favorites.indexOf(id);
  if (i === -1) {
    favorites.push(id);
    btn.classList.add('on');
    btn.setAttribute('aria-pressed', 'true');
    btn.textContent = '♥';
  } else {
    favorites.splice(i, 1);
    btn.classList.remove('on');
    btn.setAttribute('aria-pressed', 'false');
    btn.textContent = '♡';
  }
  updateFavCount();
  if (state.category === 'favs') render();
}
grid.addEventListener('click', function (e) {
  var favBtn = e.target.closest('.fav');
  if (favBtn) {
    toggleFav(favBtn.closest('.card').getAttribute('data-id'), favBtn);
    return;
  }
  var addBtn = e.target.closest('.add');
  if (addBtn) openQuickView(addBtn.getAttribute('data-id'));
});

/* ---- быстрый просмотр с выбором размера (без авто-выбора) ---- */
function openQuickView(id) {
  var card = getCard(id);
  if (!card) return;
  var p = readProduct(card);
  currentId = id;
  selectedSize = null;
  qvTitle.textContent = p.name;
  qvCategory.textContent = 'Категория: ' + p.category;
  qvVariant.textContent = p.variant;
  qvPrice.textContent = priceText(p.price);
  var srcArt = card.querySelector('.product-art');
  qvArt.className = srcArt.className + ' qv-art';
  qvArt.style.setProperty('--garment', srcArt.style.getPropertyValue('--garment') || '#333');
  qvSizes.innerHTML = '';
  p.sizes.forEach(function (s) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'size';
    b.textContent = s;
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', function () { selectSize(s); });
    qvSizes.appendChild(b);
  });
  qvHint.textContent = 'Выберите размер, чтобы добавить товар в корзину.';
  qvAdd.disabled = true;
  quickView.hidden = false;
  qvOverlay.hidden = false;
  body.style.overflow = 'hidden';
}
function selectSize(s) {
  selectedSize = s;
  Array.prototype.forEach.call(qvSizes.children, function (b) {
    var on = b.textContent === s;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  qvHint.textContent = 'Выбран размер: ' + s;
  qvAdd.disabled = false;
}
function closeQuickView() {
  quickView.hidden = true;
  qvOverlay.hidden = true;
  body.style.overflow = '';
  currentId = null;
  selectedSize = null;
}
qvClose.addEventListener('click', closeQuickView);
qvOverlay.addEventListener('click', closeQuickView);
qvAdd.addEventListener('click', function () {
  if (!currentId || !selectedSize) return;
  var p = readProduct(getCard(currentId));
  var found = null;
  cartData.forEach(function (it) {
    if (it.id === currentId && it.size === selectedSize) found = it;
  });
  if (found) {
    found.qty++;
  } else {
    cartData.push({ id: currentId, size: selectedSize, qty: 1 });
  }
  renderCart();
  showToast(p.name + ' (' + selectedSize + ') — в корзине');
  closeQuickView();
});

/* ---- корзина ---- */
function renderCart() {
  var total = 0;
  var count = 0;
  cartItemsEl.innerHTML = '';
  if (cartData.length === 0) {
    cartItemsEl.innerHTML = '<p class="cart-empty">Корзина пуста — добавьте товары из каталога.</p>';
    cartTotalEl.textContent = priceText(0);
    cartCountEl.textContent = 0;
    return;
  }
  cartData.forEach(function (it, i) {
    var p = readProduct(getCard(it.id));
    var sum = p.price * it.qty;
    total += sum;
    count += it.qty;
    var item = document.createElement('div');
    item.className = 'cart-item';
    var meta = document.createElement('div');
    meta.innerHTML = '<strong>' + p.name + '</strong><small>' + p.variant + ' · размер ' + it.size + '</small>';
    var qty = document.createElement('div');
    qty.className = 'cart-qty';
    qty.innerHTML = '<button type="button" class="qty" data-i="' + i + '" data-act="minus" aria-label="Уменьшить количество">–</button><span class="qty-n">' + it.qty + '</span><button type="button" class="qty" data-i="' + i + '" data-act="plus" aria-label="Увеличить количество">+</button>';
    meta.appendChild(qty);
    var right = document.createElement('div');
    right.className = 'cart-right';
    right.innerHTML = '<span class="price">' + priceText(sum) + '</span><button type="button" class="rem" data-i="' + i + '" aria-label="Удалить товар">✕</button>';
    item.appendChild(meta);
    item.appendChild(right);
    cartItemsEl.appendChild(item);
  });
  cartTotalEl.textContent = priceText(total);
  cartCountEl.textContent = count;
}
cartItemsEl.addEventListener('click', function (e) {
  var btn = e.target.closest('button');
  if (!btn) return;
  var i = parseInt(btn.getAttribute('data-i'), 10);
  if (btn.getAttribute('data-act') === 'plus') {
    cartData[i].qty++;
  } else if (btn.getAttribute('data-act') === 'minus') {
    cartData[i].qty--;
    if (cartData[i].qty < 1) cartData.splice(i, 1);
  } else {
    cartData.splice(i, 1);
  }
  renderCart();
});
cartClear.addEventListener('click', function () {
  cartData = [];
  renderCart();
  showToast('Корзина очищена');
});
function closeCart() {
  cart.hidden = true;
  cartOverlay.hidden = true;
}
cartBtn.addEventListener('click', function () {
  cart.hidden = !cart.hidden;
  cartOverlay.hidden = cart.hidden;
  if (!cart.hidden) renderCart();
});
cartClose.addEventListener('click', closeCart);
cartOverlay.addEventListener('click', closeCart);
document.addEventListener('keydown', function (e) {
  if (e.key !== 'Escape') return;
  if (!quickView.hidden) closeQuickView();
  if (!cart.hidden) closeCart();
});

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
}

/* ---- форма подписки (без изменений) ---- */
document.getElementById('subscribe').addEventListener('submit', function (e) {
  e.preventDefault();
  document.getElementById('message').textContent = 'Спасибо! Это демонстрационная форма, данные не отправлены.';
  this.reset();
});

render();
renderCart();
})();
