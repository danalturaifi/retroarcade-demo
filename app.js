/* Retro Arcade – interface simulation.
   Everything runs in the browser (no server). It mirrors the flow of the Java client:
   HOME -> LOGIN (connect) -> STORE (categories, add to cart) -> CART -> CHECKOUT -> MY ORDERS (cancel). */

const CATEGORIES = ['Classic Consoles', 'Accessories', 'Popular Games'];
const PRODUCTS = [
  ['C01', 'Atari 2600', 'Classic Consoles', 299.99],
  ['C02', 'Game Boy', 'Classic Consoles', 199.99],
  ['C03', 'Sega Genesis', 'Classic Consoles', 249.99],
  ['C04', 'NES', 'Classic Consoles', 229.99],
  ['A01', 'Controller', 'Accessories', 49.99],
  ['A02', 'Cable', 'Accessories', 19.99],
  ['A03', 'Carrying Case', 'Accessories', 34.99],
  ['A04', 'Cartridge Holder', 'Accessories', 24.99],
  ['G01', 'Super Mario Bros.', 'Popular Games', 59.99],
  ['G02', 'Pac-Man', 'Popular Games', 39.99],
  ['G03', 'Tetris', 'Popular Games', 29.99],
  ['G04', 'Zelda', 'Popular Games', 69.99],
].map(([id, name, cat, price]) => ({ id, name, cat, price, stock: 10 }));

const $ = id => document.getElementById(id);
const byId = id => PRODUCTS.find(p => p.id === id);
const money = n => n.toFixed(2);

let user = '', category = CATEGORIES[0], cart = [], orders = [], nextOrder = 1001, selCartId = null, selOrderId = null;

/* ---------- navigation ---------- */
function show(screen) {
  ['home', 'login', 'app'].forEach(s => $(s).classList.toggle('active', s === screen));
  window.scrollTo(0, 0);
}
function view(name) {
  ['Store', 'Checkout', 'Orders'].forEach(v => $('view' + v).classList.toggle('active', v === name));
  const t = { Store: ['RETRO ARCADE', 'RETRO COLLECTIBLES - LIMITED PIECES ONLY'],
              Checkout: ['RETRO ARCADE', 'ALMOST YOURS - CONFIRM YOUR ORDER'],
              Orders: ['MY ORDERS', 'YOUR HIGH SCORES - PAST PURCHASES'] }[name];
  $('appTitle').textContent = t[0]; $('appSub').textContent = t[1];
}
function status(msg, cls = 's-info') { const s = $('statusMsg'); s.textContent = msg; s.className = cls; }

/* ---------- modal ---------- */
function modal({ title, text, input, buttons }) {
  return new Promise(res => {
    $('mTitle').textContent = title; $('mText').textContent = text;
    const inp = $('mInput'); inp.classList.toggle('hidden', input === undefined); if (input !== undefined) inp.value = input;
    const box = $('mBtns'); box.innerHTML = '';
    buttons.forEach(b => {
      const el = document.createElement('button'); el.className = 'btn'; el.textContent = b;
      el.onclick = () => { $('modalWrap').classList.add('hidden'); res({ btn: b, value: inp.value }); };
      box.appendChild(el);
    });
    $('modalWrap').classList.remove('hidden');
    if (input !== undefined) inp.focus();
  });
}
const alertBox = (text, title = 'Message') => modal({ title, text, buttons: ['OK'] });

/* ---------- home / login ---------- */
$('startBtn').onclick = () => { show('login'); $('username').focus(); };
$('exitBtn').onclick = () => alertBox('This is the web demo – close the tab to exit. 🎮', 'Exit');

$('connectBtn').onclick = connect;
$('username').addEventListener('keydown', e => e.key === 'Enter' && connect());
function loginStatus(msg, cls) { const s = $('loginStatus'); s.textContent = msg; s.className = 'status ' + cls; }
function connect() {
  const name = $('username').value.trim();
  if (!name) return loginStatus('Please enter a username.', 'err');
  if (!/^[A-Za-z0-9_؀-ۿ ]+$/.test(name)) return loginStatus('Username: letters and numbers only.', 'err');
  loginStatus('Connecting to ' + ($('host').value || 'localhost') + ':5001 ...', 'info');
  $('connectBtn').disabled = true;
  setTimeout(() => {
    loginStatus('Connected! Welcome, ' + name + '.', 'ok');
    setTimeout(() => {
      $('connectBtn').disabled = false;
      user = name; cart = []; orders = []; $('player').textContent = user.toUpperCase();
      buildCats(); renderStore(); renderCart(); show('app'); view('Store');
      status('Loading products...', 's-info');
      setTimeout(() => status('Welcome! ' + PRODUCTS.length + ' products loaded.', 's-ok'), 500);
    }, 600);
  }, 700);
}

/* ---------- store ---------- */
function buildCats() {
  $('cats').innerHTML = '';
  CATEGORIES.forEach(c => {
    const b = document.createElement('button'); b.className = 'cat' + (c === category ? ' sel' : ''); b.textContent = c.toUpperCase();
    b.onclick = () => { category = c; buildCats(); renderStore(); };
    $('cats').appendChild(b);
  });
}
function stockText(p) {
  if (p.stock <= 0) return ['SOLD OUT', 'none'];
  if (p.stock === 1) return ['LAST PIECE!', 'low'];
  if (p.stock <= 3) return ['ONLY ' + p.stock + ' LEFT', 'low'];
  return ['IN STOCK: ' + p.stock, ''];
}
function renderStore() {
  const g = $('grid'); g.innerHTML = '';
  PRODUCTS.filter(p => p.cat === category).forEach(p => {
    const [txt, cls] = stockText(p);
    const d = document.createElement('div'); d.className = 'card' + (p.stock <= 0 ? ' out' : '');
    d.innerHTML = `<div class="imgbox"><img src="images/${p.id.toLowerCase()}.png" alt="${p.name}"></div>
      <div class="name">${p.name}</div><div class="price">${money(p.price)} SAR</div>
      <div class="stock ${cls}">${txt}</div>
      <div class="act">QTY <input type="number" min="1" max="${Math.max(p.stock, 1)}" value="1"><button class="btn">ADD</button></div>`;
    const btn = d.querySelector('button'), qty = d.querySelector('input');
    if (p.stock <= 0) { btn.disabled = true; qty.disabled = true; }
    btn.onclick = () => addToCart(p, parseInt(qty.value, 10));
    g.appendChild(d);
  });
}
function addToCart(p, q) {
  if (!Number.isInteger(q) || q < 1) return status('Could not add ' + p.name + ': Quantity must be at least 1', 's-err');
  const inCart = (cart.find(i => i.id === p.id) || { qty: 0 }).qty;
  if (inCart + q > p.stock) return status('Could not add ' + p.name + ': Not enough stock (available: ' + p.stock + ')', 's-err');
  const item = cart.find(i => i.id === p.id);
  item ? item.qty += q : cart.push({ id: p.id, name: p.name, price: p.price, qty: q });
  renderCart(); status('Added ' + q + ' x ' + p.name + ' to cart.', 's-ok');
}

/* ---------- cart ---------- */
const cartTotal = () => cart.reduce((s, i) => s + i.price * i.qty, 0);
function renderCart() {
  const body = $('cartBody'); body.innerHTML = '';
  cart.forEach(i => {
    const tr = document.createElement('tr'); if (i.id === selCartId) tr.className = 'sel';
    tr.innerHTML = `<td>${i.name}</td><td>${i.qty}</td><td>${money(i.price)}</td><td>${money(i.price * i.qty)}</td>`;
    tr.onclick = () => { selCartId = i.id; renderCart(); };
    body.appendChild(tr);
  });
  $('cartTotal').textContent = 'TOTAL: ' + money(cartTotal());
  $('cartCount').textContent = cart.reduce((s, i) => s + i.qty, 0);
}
const toggleCart = open => { $('cartPanel').classList.toggle('hidden', !open); if (open) renderCart(); };
$('navCart').onclick = () => { view('Store'); toggleCart($('cartPanel').classList.contains('hidden')); };
$('cartBack').onclick = () => toggleCart(false);
$('cartRemove').onclick = async () => {
  if (!selCartId) return alertBox('Please select a product to remove.');
  cart = cart.filter(i => i.id !== selCartId); selCartId = null; renderCart();
};
$('cartUpdate').onclick = async () => {
  const item = cart.find(i => i.id === selCartId);
  if (!item) return alertBox('Please select a product first.');
  const r = await modal({ title: 'Update quantity', text: 'Enter new quantity:', input: item.qty, buttons: ['OK', 'Cancel'] });
  if (r.btn !== 'OK') return;
  const n = Number(r.value.trim());
  if (!Number.isInteger(n)) return alertBox('Please enter a valid whole number.');
  if (n < 1) return alertBox('Quantity must be at least 1.');
  item.qty = n; renderCart();
};
$('cartOrder').onclick = () => {
  if (!cart.length) return alertBox('Your cart is empty!');
  $('coTotal').textContent = 'TOTAL: ' + money(cartTotal());
  $('coMsg').textContent = 'READY TO PLACE YOUR ORDER?'; $('coMsg').className = 'coMsg';
  $('coInfo').textContent = 'Please confirm your purchase.'; $('coConfirm').disabled = false;
  view('Checkout');
};

/* ---------- checkout ---------- */
$('coCancel').onclick = () => { view('Store'); toggleCart(true); };
$('coConfirm').onclick = () => {
  $('coConfirm').disabled = true; $('coMsg').textContent = 'PLACING YOUR ORDER...'; $('coMsg').className = 'coMsg';
  setTimeout(async () => {
    // server-side check: every line must still have enough stock
    const bad = cart.find(i => i.qty > byId(i.id).stock);
    if (bad) {
      $('coMsg').textContent = 'ORDER FAILED!'; $('coMsg').className = 'coMsg err';
      $('coInfo').textContent = 'Not enough stock for ' + bad.name + ' (available: ' + byId(bad.id).stock + ')';
      $('coConfirm').disabled = false; return;
    }
    const id = 'O' + nextOrder++;
    const total = cartTotal();
    cart.forEach(i => byId(i.id).stock -= i.qty);
    orders.unshift({ id, time: new Date(), status: 'ACTIVE', total, lines: cart.map(i => ({ ...i })) });
    cart = []; selCartId = null; renderCart(); renderStore(); toggleCart(false);
    $('coMsg').textContent = 'ORDER PLACED SUCCESSFULLY!'; $('coMsg').className = 'coMsg ok';
    await alertBox('Order ' + id + ' placed successfully!\nTotal: ' + money(total) + ' SAR', 'Order');
    status('Order ' + id + ' placed. Stock updated.', 's-ok');
    view('Store');
  }, 700);
};

/* ---------- my orders ---------- */
const fmt = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + ' ' + d.toTimeString().slice(0, 8);
function renderOrders() {
  const body = $('ordersBody'); body.innerHTML = '';
  $('emptyOrders').classList.toggle('hidden', orders.length > 0);
  $('ordersTable').classList.toggle('hidden', orders.length === 0);
  orders.forEach(o => {
    const tr = document.createElement('tr'); if (o.id === selOrderId) tr.className = 'sel';
    tr.innerHTML = `<td>${o.id}</td><td>${fmt(o.time)}</td><td>${o.lines.reduce((s, l) => s + l.qty, 0)}</td><td>${money(o.total)}</td>
      <td class="${o.status === 'ACTIVE' ? 'st-active' : 'st-cancel'}">${o.status}</td>`;
    tr.onclick = () => { selOrderId = o.id; renderOrders(); };
    body.appendChild(tr);
  });
  const o = orders.find(x => x.id === selOrderId), db = $('detBody'); db.innerHTML = '';
  if (o) {
    $('detTitle').textContent = 'ORDER ' + o.id + ' – DETAILS';
    o.lines.forEach(l => db.insertAdjacentHTML('beforeend', `<tr><td>${l.id}</td><td>${l.name}</td><td>${l.qty}</td><td>${money(l.price)}</td><td>${money(l.price * l.qty)}</td></tr>`));
    $('detTotal').textContent = 'TOTAL: ' + money(o.total) + ' SAR';
  } else { $('detTitle').textContent = 'SELECT AN ORDER TO SEE ITS DETAILS'; $('detTotal').innerHTML = '&nbsp;'; }
  $('cancelOrder').disabled = !(o && o.status === 'ACTIVE');
}
$('navOrders').onclick = () => { view('Orders'); selOrderId = null; renderOrders(); status('Connected as ' + user, 's-ok'); };
$('ordersBack').onclick = $('navStore').onclick = () => { view('Store'); };
$('cancelOrder').onclick = async () => {
  const o = orders.find(x => x.id === selOrderId); if (!o) return;
  const r = await modal({ title: 'Cancel order', text: 'Cancel order ' + o.id + '?\nThe stock will be given back to the store.', buttons: ['Yes', 'No'] });
  if (r.btn !== 'Yes') return;
  o.status = 'CANCELLED'; o.lines.forEach(l => byId(l.id).stock += l.qty);
  renderOrders(); renderStore(); status('Order ' + o.id + ' cancelled. Stock restored.', 's-warn');
};

/* ---------- logout ---------- */
$('navLogout').onclick = async () => {
  const r = await modal({ title: 'Logout', text: 'Log out and return to the front page?\nYour cart will be cleared.', buttons: ['Yes', 'No'] });
  if (r.btn !== 'Yes') return;
  user = ''; cart = []; orders = []; PRODUCTS.forEach(p => p.stock = 10); $('username').value = ''; loginStatus(' ', '');
  toggleCart(false); show('home');
};

/* demo shortcut: press Enter on the home screen to START */
document.addEventListener('keydown', e => { if (e.key === 'Enter' && $('home').classList.contains('active')) $('startBtn').click(); });
