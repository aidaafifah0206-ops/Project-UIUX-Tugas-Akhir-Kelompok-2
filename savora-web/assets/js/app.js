const B = location.pathname.includes("/pages/") ? "../../" : "";
const ROUTES = {
  home: `${B}pages/frontend/index.html`,
  menu: `${B}pages/frontend/menu.html`,
  about: `${B}pages/frontend/about.html`,
  contact: `${B}pages/frontend/about.html#contact`,
  track: `${B}pages/frontend/tracking.html`,
  admin: `${B}pages/admin/index.html`,
};

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rp = (n) => "Rp " + Number(n).toLocaleString("id-ID");
const esc = (s) =>
  String(s).replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
const get = (k, d) => {
  try {
    const v = JSON.parse(localStorage.getItem(k));
    return v == null ? d : v;
  } catch (e) {
    return d;
  }
};
const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));

const imgUrl = (p) => {
  if (!p) return "";
  const raw = String(p).trim();
  if (/^(https?:|data:|blob:)/i.test(raw)) return raw;
  const normalized = raw.startsWith("img/") ? "assets/" + raw : raw;
  return B + normalized.replace(/^\/+/, "");
};

const menu = () => {
  let m = get("savora_menu", null);
  if (!m) {
    m = DEFAULT_MENU;
    put("savora_menu", m);
    return m;
  }
  // Auto-migrate legacy img/ paths from older localStorage entries
  let changed = false;
  m = m.map((item) => {
    if (item && typeof item.img === "string" && item.img.startsWith("img/")) {
      changed = true;
      return { ...item, img: "assets/" + item.img };
    }
    return item;
  });
  if (changed) put("savora_menu", m);
  return m;
};

const cart = () => get("savora_cart", {});
const user = () => get("savora_user", null);
const users = () => get("savora_users", []);
const orders = () => get("savora_orders", []);
const msgs = () => get("savora_messages", []);

const payLabel = (p) =>
  ({ tunai: "Tunai", transfer: "Transfer Bank", qris: "QRIS" })[p] || p || "-";

const payStatusText = (o) => {
  if (o.paid) return "Sudah Bayar / Lunas";
  if (o.pay === "tunai") return "Menunggu Pembayaran di Kasir";
  return o.status || "Belum Bayar";
};

let pending = null,
  SPY = "about",
  catSel = "all";

function seed() {
  if (localStorage.getItem("savora_seed")) return;
  localStorage.setItem("savora_seed", "1");
  put("savora_orders", [
    {
      code: "SVR-202601",
      type: "delivery",
      name: "Contoh",
      phone: "0812",
      address: "Depok",
      table: "",
      pay: "qris",
      items: [{ name: "Rawon", qty: 2, price: 35000 }],
      sub: 70000,
      disc: 0,
      bonus: 0,
      total: 70000,
      paid: true,
      status: "Sudah Bayar / Lunas",
      step: 1,
      date: new Date().toISOString(),
    },
  ]);
  put("savora_messages", [
    {
      id: 1,
      name: "Contoh",
      email: "contoh@mail.com",
      kind: "Kritik & Saran",
      text: "Rawonnya enak sekali!",
      date: new Date().toISOString(),
      read: false,
    },
  ]);
}

const pic = (m) => {
  const src = imgUrl(m.img);
  return src
    ? `<img src="${esc(src)}" alt="${esc(m.name)}" loading="lazy" data-fallback="${esc(m.name)}" class="w-full h-full object-cover">`
    : `<div class="w-full h-full bg-sand flex items-center justify-center font-serif text-terra text-lg">${esc(m.name)}</div>`;
};

function imgFail(el, name) {
  const d = document.createElement("div");
  d.className =
    "w-full h-full bg-sand flex items-center justify-center font-serif text-terra text-lg px-2 text-center";
  d.textContent = name;
  el.replaceWith(d);
}

// Fallback gambar gagal dimuat, dipasang lewat listener (bukan onerror inline).
// Event "error" tidak naik ke atas, jadi ditangkap pada fase capture.
document.addEventListener(
  "error",
  (e) => {
    const el = e.target;
    if (el instanceof HTMLImageElement && "fallback" in el.dataset) {
      imgFail(el, el.dataset.fallback);
    }
  },
  true,
);

function calc(c) {
  const items = menu()
    .filter((m) => c[m.id] > 0)
    .map((m) => ({ id: m.id, name: m.name, qty: c[m.id], price: m.price }));
  const sub = items.reduce((a, i) => a + i.qty * i.price, 0),
    n = items.reduce((a, i) => a + i.qty, 0);
  const disc = n >= 3 ? Math.round(sub * 0.1) : 0,
    bonus = n >= 5 ? 2 : 0;
  return { items, sub, n, disc, bonus, total: sub - disc };
}

function setQty(id, d) {
  // Pembatasan: wajib login sebelum menambahkan pesanan
  if (d > 0 && !user()) {
    openAuth(
      "login",
      "Silakan login atau daftar terlebih dahulu untuk menambahkan pesanan.",
    );
    return;
  }
  const c = cart();
  c[id] = Math.max(0, (c[id] || 0) + d);
  if (!c[id]) delete c[id];
  put("savora_cart", c);
  badge();
  window.dispatchEvent(new Event("cart"));
}

function badge() {
  const n = calc(cart()).n;
  $$(".cart-badge").forEach((b) => {
    b.textContent = n;
    b.classList.toggle("hide", !n);
  });
}

function card(m) {
  const q = cart()[m.id] || 0;
  return `<div class="bg-ivory border border-line rounded-2xl overflow-hidden flex flex-col"><div class="h-44 sm:h-48">${pic(m)}</div><div class="p-4 flex-1 flex flex-col"><div class="flex justify-between gap-2"><h3 class="text-lg font-bold">${esc(m.name)}</h3><span class="text-terra font-semibold text-sm whitespace-nowrap">${rp(m.price)}</span></div><p class="text-muted text-sm mt-1 flex-1">${esc(m.desc || "")}</p><div class="mt-3">${
    q
      ? `<div class="inline-flex items-center gap-2 bg-sand rounded-full px-2 py-1"><button type="button" onclick="setQty(${m.id},-1)" class="w-7 h-7 rounded-full bg-jati text-white">−</button><span class="w-6 text-center font-semibold">${q}</span><button type="button" onclick="setQty(${m.id},1)" class="w-7 h-7 rounded-full bg-jati text-white">+</button></div>`
      : `<button type="button" onclick="setQty(${m.id},1)" class="px-4 py-2 rounded-full bg-jati text-white text-sm font-semibold hover:bg-espresso transition">+ Tambah Pesanan</button>`
  }</div></div></div>`;
}

function renderHome() {
  const f = $("#featured");
  if (!f) return;
  f.innerHTML = menu()
    .filter((m) => m.pop)
    .map(card)
    .join("");
}

function setCat(c) {
  catSel = c;
  renderMenu();
}

function renderMenu() {
  const g = $("#grid");
  if (!g) return;
  const q = ($("#q").value || "").toLowerCase(),
    all = menu();
  $$("[data-cat]").forEach((b) => {
    const k = b.dataset.cat,
      n = k === "all" ? all.length : all.filter((m) => m.cat === k).length;
    b.textContent =
      (k === "all"
        ? "Semua Menu"
        : k === "makanan"
          ? "Makanan Nusantara"
          : "Minuman Segar") +
      " " +
      n;
    b.className = `px-4 py-2 rounded-full text-sm border transition ${catSel === k ? "bg-jati text-white border-jati" : "border-line hover:bg-sand"}`;
  });
  g.innerHTML =
    all
      .filter(
        (m) =>
          (catSel === "all" || m.cat === catSel) &&
          m.name.toLowerCase().includes(q),
      )
      .map(card)
      .join("") || '<p class="text-muted">Menu tidak ditemukan.</p>';
}

function activeKey() {
  const p = location.pathname;
  if (p.includes("/pages/frontend/")) {
    const file = p.split("/").pop() || "index.html";
    if (file === "about.html") return SPY;
    return (
      {
        "index.html": "home",
        "menu.html": "menu",
        "tracking.html": "track",
      }[file] || ""
    );
  }
  return "";
}

function renderNav() {
  const el = $("#nav");
  if (!el) return;
  const a = activeKey(),
    u = user(),
    link = (on) =>
      on ? "bg-gold text-espresso font-semibold" : "hover:bg-espresso";
  const LINKS = [
    [ROUTES.home, "Beranda", "home"],
    [ROUTES.menu, "Menu", "menu"],
    [ROUTES.about, "About", "about"],
    [ROUTES.contact, "Contact", "contact"],
  ];
  const displayName = u
    ? esc(u.name || u.username || (u.email || "").split("@")[0])
    : "";
  el.innerHTML = `<header class="sticky top-0 z-40 w-full bg-jati text-ivory shadow-md"><div class="page-container py-2.5 flex flex-wrap items-center justify-between gap-2">
  <a href="${ROUTES.home}" class="flex items-center gap-2 shrink-0"><img src="${B}assets/img/logo.png" alt="SAVORA" class="h-9 w-9 object-contain bg-ivory rounded-full p-0.5" onerror="this.style.display='none'"><span class="font-serif text-xl font-bold">SAVORA</span></a>
  <nav class="flex flex-wrap gap-1">${LINKS.map(([h, t, k]) => `<a href="${h}" class="px-3 py-1.5 rounded-full text-sm whitespace-nowrap transition ${link(a === k)}">${t}</a>`).join("")}</nav>
  <div class="flex flex-wrap items-center gap-2 text-sm shrink-0">
    <a href="${ROUTES.track}" class="px-3 py-1.5 rounded-full whitespace-nowrap transition ${link(a === "track")}">Lacak Pesanan</a>
    <button type="button" onclick="openCart()" class="relative px-3 py-1.5 rounded-full bg-terra hover:bg-espresso transition whitespace-nowrap">Keranjang<span class="cart-badge absolute -top-1 -right-1 bg-gold text-espresso text-xs font-bold rounded-full px-1.5 hide">0</span></button>
    ${u?.role === "admin" ? `<a href="${ROUTES.admin}" class="px-3 py-1.5 rounded-full border border-gold hover:bg-espresso transition whitespace-nowrap">Admin</a>` : ""}
    ${
      u
        ? `<span class="hidden md:inline-block px-2.5 py-1 rounded-full bg-espresso/60 text-gold text-xs font-semibold">Halo, ${displayName}</span><button type="button" onclick="logout()" class="px-3 py-1.5 rounded-full border border-gold hover:bg-espresso transition whitespace-nowrap">Keluar</button>`
        : `<button type="button" onclick="openAuth('login')" class="px-3 py-1.5 rounded-full border border-gold hover:bg-espresso transition whitespace-nowrap">Login</button>`
    }
  </div></div></header>`;
  badge();
}

function renderFooter() {
  const el = $("#footer");
  if (!el) return;
  el.innerHTML = `<footer class="w-full bg-jati text-ivory mt-14"><div class="page-container py-10 grid sm:grid-cols-2 md:grid-cols-4 gap-8 text-sm">
    <div>
      <div class="flex items-center gap-2 mb-2"><img src="${B}assets/img/logo.png" alt="SAVORA" class="h-10 w-10 bg-ivory rounded-full p-1" onerror="this.style.display='none'"><span class="font-serif text-xl font-bold">SAVORA</span></div>
      <p class="text-ivory/70">Every Flavor, One Destination.</p>
    </div>
    <div>
      <p class="font-semibold mb-2">Navigasi</p>
      <ul class="space-y-1.5 text-ivory/70">
        <li><a href="${ROUTES.home}" class="hover:text-gold">Beranda</a></li>
        <li><a href="${ROUTES.menu}" class="hover:text-gold">Menu</a></li>
        <li><a href="${ROUTES.about}" class="hover:text-gold">About &amp; Contact</a></li>
        <li><a href="${ROUTES.track}" class="hover:text-gold">Lacak Pesanan</a></li>
      </ul>
    </div>
    <div>
      <p class="font-semibold mb-2">Kunjungi Kami</p>
      <p class="text-ivory/70">Jl. Nusantara No. 12 Depok<br>Setiap hari 10.00–22.00</p>
    </div>
    <div>
      <p class="font-semibold mb-2">Hubungi</p>
      <p class="text-ivory/70">0812-0000-0000<br>halo@savora.id</p>
    </div>
  </div>
  <div class="border-t border-ivory/10 text-center text-ivory/50 text-xs py-5">© 2026 SAVORA. Semua hak dilindungi.</div></footer>`;
}

function box(id, inner) {
  return `<div id="${id}" onclick="if(event.target===this)closeM('${id}')" class="hide fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] overflow-y-auto p-4 flex items-start justify-center"><div class="bg-ivory border border-line rounded-2xl p-5 md:p-6 w-full ${id === "cart" ? "max-w-4xl" : "max-w-md"} relative mt-10 md:mt-16 shadow-xl"><button type="button" onclick="closeM('${id}')" aria-label="Tutup" class="absolute right-4 top-3 w-8 h-8 flex items-center justify-center rounded-full text-2xl text-muted hover:text-espresso hover:bg-sand transition">×</button>${inner}</div></div>`;
}

const INP =
  "w-full border border-line rounded-lg p-2.5 bg-white focus:outline-none focus:border-gold";

function ensureModals() {
  document.body.insertAdjacentHTML(
    "beforeend",
    [
      box(
        "cart",
        `<h2 class="text-2xl font-bold mb-4">Checkout</h2><div class="grid md:grid-cols-2 gap-6"><div id="c-left"></div><div class="space-y-3">
      <div class="flex gap-2 text-sm"><label class="flex-1 border border-line rounded-lg p-2 bg-white cursor-pointer"><input type="radio" name="ty" value="dine-in" checked onchange="tyChange()"> Makan di Tempat (Dine-in)</label><label class="flex-1 border border-line rounded-lg p-2 bg-white cursor-pointer"><input type="radio" name="ty" value="delivery" onchange="tyChange()"> Diantar (Delivery)</label></div>
      <input id="f-table" placeholder="Nomor Meja" class="${INP}">
      <div id="f-del" class="hide space-y-3"><input id="f-phone" placeholder="Nomor HP" class="${INP}"><textarea id="f-addr" placeholder="Alamat Lengkap" class="${INP}"></textarea></div>
      <input id="f-name" placeholder="Nama Pemesan" class="${INP}">
      <select id="f-pay" class="${INP}"><option value="tunai">Tunai (Bayar di Kasir)</option><option value="transfer">Transfer Bank</option><option value="qris">QRIS</option></select>
      <button type="button" onclick="confirmOrder()" class="w-full py-3 rounded-full bg-jati text-white font-semibold hover:bg-espresso transition">Konfirmasi Pesanan</button>
      <p id="c-err" class="text-terra text-sm"></p></div></div>`,
      ),
      box("pay", `<div id="pay-body"></div>`),
      box("ok", `<div id="ok-body"></div>`),
      box(
        "auth",
        `<div class="pr-8 mb-4">
          <h2 id="auth-title" class="text-2xl font-bold">Login</h2>
          <p id="auth-sub" class="text-sm text-muted mt-0.5">Masuk ke akun SAVORA Anda.</p>
        </div>
        <div id="auth-notice" class="hide mb-4 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-950"></div>
        <div class="grid grid-cols-2 gap-1 p-1 rounded-full bg-sand mb-5 text-sm">
          <button type="button" id="tab-login" onclick="setAuthTab('login')" class="py-2 rounded-full font-semibold transition bg-jati text-ivory">Login</button>
          <button type="button" id="tab-register" onclick="setAuthTab('register')" class="py-2 rounded-full font-semibold transition text-muted hover:text-espresso">Register</button>
        </div>

        <form id="panel-login" onsubmit="doLogin();return false;" class="space-y-3">
          <input id="l-username" type="text" placeholder="Username" autocomplete="username" class="${INP}">
          <input id="l-pass" type="password" placeholder="Password" autocomplete="current-password" class="${INP}">
          <label class="text-sm flex items-center gap-2 cursor-pointer"><input type="checkbox" class="accent-jati"> Ingat saya</label>
          <button type="submit" class="w-full py-2.5 rounded-full bg-jati text-white font-semibold hover:bg-espresso transition">Masuk</button>
          <div class="grid grid-cols-2 gap-2">
            <button type="button" onclick="doLogin('user')" class="py-2 rounded-full border border-jati text-sm hover:bg-sand transition">Demo User</button>
            <button type="button" onclick="doLogin('admin')" class="py-2 rounded-full border border-jati text-sm hover:bg-sand transition">Demo Admin</button>
          </div>
          <p class="text-xs text-muted text-center">Admin: admin / admin123</p>
          <p id="l-err" class="text-terra text-sm hide"></p>
          <p id="l-ok" class="text-green-700 text-sm hide"></p>
        </form>

        <form id="panel-register" onsubmit="doRegister();return false;" class="hide space-y-3">
          <input id="r-name" type="text" placeholder="Nama Lengkap" class="${INP}">
          <input id="r-username" type="text" placeholder="Username (min. 3 karakter, tanpa spasi)" autocomplete="username" class="${INP}">
          <input id="r-phone" type="tel" placeholder="Nomor HP / WhatsApp" class="${INP}">
          <input id="r-pass" type="password" placeholder="Password (min. 6 karakter)" autocomplete="new-password" class="${INP}">
          <input id="r-pass2" type="password" placeholder="Konfirmasi Password" autocomplete="new-password" class="${INP}">
          <label class="flex items-start gap-2 text-xs text-muted cursor-pointer pt-0.5">
            <input id="r-agree" type="checkbox" class="mt-0.5 accent-jati">
            <span>Saya menyetujui syarat dan ketentuan layanan SAVORA.</span>
          </label>
          <button type="submit" class="w-full py-2.5 rounded-full bg-jati text-white font-semibold hover:bg-espresso transition">Daftar Sekarang</button>
          <p id="r-err" class="text-terra text-sm hide"></p>
          <p id="r-ok" class="text-green-700 text-sm hide"></p>
          <p class="text-sm text-center text-muted pt-2 border-t border-line">Sudah punya akun? <button type="button" onclick="setAuthTab('login')" class="text-terra font-semibold underline">Masuk di sini</button></p>
        </form>`,
      ),
    ].join(""),
  );
}

function openM(id) {
  const el = $("#" + id);
  if (el) el.classList.remove("hide");
}
function closeM(id) {
  const el = $("#" + id);
  if (el) el.classList.add("hide");
}

function setAuthTab(tab = "login") {
  const isReg = tab === "register";
  $("#panel-login")?.classList.toggle("hide", isReg);
  $("#panel-register")?.classList.toggle("hide", !isReg);
  $("#tab-login").className =
    `py-2 rounded-full font-semibold transition ${!isReg ? "bg-jati text-ivory" : "text-muted hover:text-espresso"}`;
  $("#tab-register").className =
    `py-2 rounded-full font-semibold transition ${isReg ? "bg-jati text-ivory" : "text-muted hover:text-espresso"}`;
  $("#auth-title").textContent = isReg ? "Daftar Akun" : "Login";
  $("#auth-sub").textContent = isReg
    ? "Buat akun baru untuk memesan makanan di SAVORA."
    : "Masuk ke akun SAVORA Anda.";
  ["l-err", "l-ok", "r-err", "r-ok"].forEach((id) => {
    const el = $("#" + id);
    if (el) {
      el.textContent = "";
      el.classList.add("hide");
    }
  });
}

function openAuth(tab = "login", notice = "") {
  const nEl = $("#auth-notice");
  if (nEl) {
    nEl.textContent = notice;
    nEl.classList.toggle("hide", !notice);
  }
  setAuthTab(tab);
  openM("auth");
}

function openCart() {
  const u = user();
  if (u) {
    if ($("#f-name") && !$("#f-name").value.trim() && u.name) {
      $("#f-name").value = u.name;
    }
    if ($("#f-phone") && !$("#f-phone").value.trim() && u.phone) {
      $("#f-phone").value = u.phone;
    }
  }
  renderCart();
  tyChange();
  openM("cart");
}

function renderCart() {
  const L = $("#c-left");
  if (!L) return;
  const r = calc(cart());
  if (!r.items.length) {
    L.innerHTML = `<p class="text-muted">Keranjang masih kosong. <a href="${ROUTES.menu}" class="text-terra underline">Pilih menu</a></p>`;
    return;
  }
  L.innerHTML =
    r.items
      .map(
        (i) =>
          `<div class="flex justify-between items-center py-2 border-b border-line gap-2"><div><p class="font-semibold">${esc(i.name)}</p><p class="text-sm text-muted">${rp(i.price)}</p></div><div class="flex items-center gap-2"><button type="button" onclick="setQty(${i.id},-1)" class="w-7 h-7 rounded-full bg-jati text-white">−</button><span>${i.qty}</span><button type="button" onclick="setQty(${i.id},1)" class="w-7 h-7 rounded-full bg-jati text-white">+</button><button type="button" onclick="setQty(${i.id},-99)" class="text-terra text-sm ml-2">Hapus</button></div></div>`,
      )
      .join("") +
    `
  <div class="text-sm space-y-1 pt-3"><div class="flex justify-between"><span>Subtotal</span><span>${rp(r.sub)}</span></div>
  <div class="flex justify-between text-terra"><span>Diskon 10% (min. 3 item)</span><span>−${rp(r.disc)}</span></div>
  <div class="flex justify-between text-terra"><span>Bonus 2 Air Mineral (min. 5 item)</span><span>${r.bonus ? "Gratis" : "Belum memenuhi"}</span></div>
  <div class="flex justify-between font-bold text-lg pt-2"><span>Total Akhir</span><span>${rp(r.total)}</span></div></div>`;
}

function syncPayOptions(sel, isDelivery) {
  if (!sel) return;
  const prev = sel.value;
  const opts = isDelivery
    ? [
        ["transfer", "Transfer Bank"],
        ["qris", "QRIS"],
      ]
    : [
        ["tunai", "Tunai (Bayar di Kasir)"],
        ["transfer", "Transfer Bank"],
        ["qris", "QRIS"],
      ];
  sel.innerHTML = opts
    .map(([v, label]) => `<option value="${v}">${label}</option>`)
    .join("");
  if (opts.some(([v]) => v === prev)) sel.value = prev;
  else sel.value = opts[0][0];
}

function tyChange() {
  const d = $("input[name=ty]:checked").value === "delivery";
  $("#f-del").classList.toggle("hide", !d);
  $("#f-table").classList.toggle("hide", d);
  syncPayOptions($("#f-pay"), d);
}

function confirmOrder() {
  if (!user()) {
    closeM("cart");
    openAuth(
      "login",
      "Silakan login atau daftar terlebih dahulu untuk menyelesaikan pesanan.",
    );
    return;
  }
  const r = calc(cart()),
    err = $("#c-err");
  const ty = $("input[name=ty]:checked").value,
    name = $("#f-name").value.trim(),
    pay = $("#f-pay").value;
  if (!r.items.length) return (err.textContent = "Keranjang kosong.");
  if (!name) return (err.textContent = "Nama pemesan wajib diisi.");
  if (ty === "dine-in" && !$("#f-table").value.trim())
    return (err.textContent = "Nomor meja wajib diisi.");
  if (
    ty === "delivery" &&
    (!$("#f-phone").value.trim() || !$("#f-addr").value.trim())
  )
    return (err.textContent = "Nomor HP dan alamat wajib diisi.");
  if (ty === "delivery" && pay === "tunai")
    return (err.textContent =
      "Pembayaran tunai tidak tersedia untuk Delivery. Pilih Transfer Bank atau QRIS.");
  err.textContent = "";
  pending = {
    type: ty,
    name,
    pay,
    table: $("#f-table").value.trim(),
    phone: $("#f-phone").value.trim(),
    address: $("#f-addr").value.trim(),
  };
  if (pay === "qris" || pay === "transfer") showPay(pay, r.total);
  else placeOrder(false);
}

function showPay(m, total) {
  const cells = Array.from({ length: 81 }, (_, i) =>
    (i * 37 + (i % 7)) % 3 === 0 || i % 9 === 0 ? 1 : 0,
  );
  const qr = `<svg viewBox="0 0 9 9" class="w-44 h-44 mx-auto bg-white p-2 rounded">${cells.map((v, i) => (v ? `<rect x="${i % 9}" y="${Math.floor(i / 9)}" width="1" height="1" fill="#2C1A12"/>` : "")).join("")}</svg>`;
  const body =
    m === "qris"
      ? `<p class="font-semibold text-center mb-2">Scan Kode QR SAVORA</p>${qr}`
      : `<div class="space-y-2">${[
          ["Bank BCA", "123-456-7890"],
          ["Bank Mandiri", "098-765-4321"],
        ]
          .map(
            ([b, n]) =>
              `<div class="flex justify-between items-center border border-line rounded-lg p-3 bg-white"><div><p class="font-semibold">${b}</p><p class="text-sm text-muted">${n} a.n. SAVORA</p></div><button type="button" onclick="navigator.clipboard&&navigator.clipboard.writeText('${n}');this.textContent='Tersalin'" class="text-sm px-3 py-1 rounded-full bg-jati text-white">Salin</button></div>`,
          )
          .join("")}</div>`;
  $("#pay-body").innerHTML =
    `<h2 class="text-xl font-bold mb-3">${m === "qris" ? "Pembayaran QRIS" : "Transfer Bank"}</h2>${body}<p class="text-center mt-4">Total: <b class="text-terra text-xl">${rp(total)}</b></p><div class="flex gap-2 mt-5"><button type="button" onclick="closeM('pay');openCart()" class="flex-1 py-2.5 rounded-full border border-jati hover:bg-sand transition">Ganti Metode Pembayaran</button><button type="button" onclick="placeOrder(true)" class="flex-1 py-2.5 rounded-full bg-jati text-white hover:bg-espresso transition">Saya Sudah Bayar</button></div>`;
  closeM("cart");
  openM("pay");
}

function placeOrder(paid) {
  const r = calc(cart()),
    code = "SVR-" + Math.random().toString(36).slice(2, 8).toUpperCase();
  const isCash = pending.pay === "tunai";
  const status = paid
    ? "Sudah Bayar / Lunas"
    : isCash
      ? "Menunggu Pembayaran di Kasir"
      : "Belum Bayar";
  const o = {
    code,
    ...pending,
    items: r.items.map(({ name, qty, price }) => ({ name, qty, price })),
    sub: r.sub,
    disc: r.disc,
    bonus: r.bonus,
    total: r.total,
    paid,
    status,
    step: 0,
    date: new Date().toISOString(),
  };
  put("savora_orders", [o, ...orders()]);
  put("savora_cart", {});
  pending = null;
  badge();
  window.dispatchEvent(new Event("cart"));
  closeM("cart");
  closeM("pay");
  showOk(o);
}

function showOk(o) {
  const isCashUnpaid = o.pay === "tunai" && !o.paid;
  const statusCls = o.paid
    ? "bg-green-100 text-green-800"
    : "bg-amber-100 text-amber-900";
  const cashNote = isCashUnpaid
    ? `<div class="bg-amber-50 border border-amber-300 text-amber-950 rounded-xl p-3.5 mb-3 text-sm text-left">
        <p class="font-semibold mb-1">Instruksi Pembayaran Tunai</p>
        <p>Silakan lakukan pembayaran tunai langsung ke kasir dengan menyebutkan nama atau nomor pesanan Anda (<b>${esc(o.code)}</b>).</p>
      </div>`
    : "";
  $("#ok-body").innerHTML =
    `<div class="text-center"><div class="text-4xl">✅</div><h2 class="text-2xl font-bold mt-1">Pesanan Berhasil</h2><p class="text-muted text-sm mb-4">Simpan kode ini untuk melacak pesanan.</p>
  <div class="bg-sand rounded-xl p-4 mb-3"><p class="text-sm text-muted">Kode Pesanan</p><p class="text-2xl font-bold tracking-widest text-terra">${esc(o.code)}</p><p class="text-sm mt-2"><span class="inline-block px-3 py-1 rounded-full text-xs font-semibold ${statusCls}">${esc(payStatusText(o))}</span></p><p class="text-xs text-muted mt-1.5">Metode: ${esc(payLabel(o.pay))}</p></div>
  ${cashNote}
  <div class="text-left text-sm border-t border-dashed border-line pt-3 mb-4">${o.items.map((i) => `<div class="flex justify-between"><span>${i.qty}× ${esc(i.name)}</span><span>${rp(i.qty * i.price)}</span></div>`).join("")}${o.bonus ? '<div class="flex justify-between text-terra"><span>Bonus</span><span>2 Air Mineral (Gratis)</span></div>' : ""}<div class="flex justify-between text-terra"><span>Diskon</span><span>−${rp(o.disc)}</span></div><div class="flex justify-between font-bold mt-1"><span>Total</span><span>${rp(o.total)}</span></div></div>
  <div class="grid grid-cols-2 gap-2"><button type="button" onclick="navigator.clipboard&&navigator.clipboard.writeText('${esc(o.code)}');this.textContent='Tersalin'" class="py-2.5 rounded-full border border-jati hover:bg-sand transition">Salin Kode</button><a href="${ROUTES.track}?code=${esc(o.code)}" class="py-2.5 rounded-full bg-jati text-white hover:bg-espresso transition">Lacak Pesanan</a></div></div>`;
  openM("ok");
}

function registerAccount({ name, username, phone, password, confirm }) {
  const n = (name || "").trim();
  const u = (username || "").trim().toLowerCase();
  const ph = (phone || "").trim();
  const p = password || "";
  const p2 = confirm || "";

  if (!n || !u || !p || !p2) {
    return {
      ok: false,
      error: "Nama, username, password, dan konfirmasi wajib diisi.",
    };
  }
  if (!/^[a-z0-9._-]{3,}$/.test(u)) {
    return {
      ok: false,
      error:
        "Username minimal 3 karakter (hanya huruf, angka, titik, garis bawah, atau tanda hubung tanpa spasi).",
    };
  }
  if (p.length < 6) {
    return { ok: false, error: "Password minimal 6 karakter." };
  }
  if (p !== p2) {
    return { ok: false, error: "Konfirmasi password tidak cocok." };
  }
  if (u === "admin") {
    return { ok: false, error: "Username tersebut sudah digunakan." };
  }
  const list = users();
  if (list.some((x) => (x.username || "").toLowerCase() === u)) {
    return { ok: false, error: "Username sudah terdaftar. Silakan login." };
  }
  const newUser = {
    id: Date.now(),
    name: n,
    username: u,
    phone: ph,
    password: p,
    role: "user",
    createdAt: new Date().toISOString(),
  };
  put("savora_users", [newUser, ...list]);
  const session = {
    id: newUser.id,
    name: n,
    username: u,
    phone: ph,
    role: "user",
  };
  put("savora_user", session);
  return { ok: true, user: session };
}

function loginAccount({ username, password }) {
  const u = (username || "").trim().toLowerCase();
  const p = password || "";
  if (!u || !p) {
    return { ok: false, error: "Username dan password wajib diisi." };
  }
  if (u === "admin" && p === "admin123") {
    const admin = { name: "Admin SAVORA", username: "admin", role: "admin" };
    put("savora_user", admin);
    return { ok: true, user: admin };
  }
  const found = users().find((x) => (x.username || "").toLowerCase() === u);
  if (!found) {
    return {
      ok: false,
      error: "Username belum terdaftar. Silakan register terlebih dahulu.",
    };
  }
  if (found.password !== p) {
    return { ok: false, error: "Password salah. Silakan coba lagi." };
  }
  const session = {
    id: found.id,
    name: found.name,
    username: found.username,
    phone: found.phone || "",
    role: found.role || "user",
  };
  put("savora_user", session);
  return { ok: true, user: session };
}

function finishAuthUI(u) {
  if (u.role === "admin") {
    location.href = ROUTES.admin;
    return;
  }
  // Tutup modal otomatis & tetap di halaman aktif
  closeM("auth");
  $("#panel-login")?.reset();
  $("#panel-register")?.reset();
  renderNav();
  renderHome();
  renderMenu();
  renderCart();
}

function doRegister() {
  const err = $("#r-err");
  const okEl = $("#r-ok");
  err.classList.add("hide");
  okEl.classList.add("hide");
  if (!$("#r-agree").checked) {
    err.textContent = "Harap setujui syarat dan ketentuan layanan.";
    err.classList.remove("hide");
    return;
  }
  const res = registerAccount({
    name: $("#r-name").value,
    username: $("#r-username").value,
    phone: $("#r-phone").value,
    password: $("#r-pass").value,
    confirm: $("#r-pass2").value,
  });
  if (!res.ok) {
    err.textContent = res.error;
    err.classList.remove("hide");
    return;
  }
  okEl.textContent = "Pendaftaran berhasil!";
  okEl.classList.remove("hide");
  setTimeout(() => finishAuthUI(res.user), 350);
}

function doLogin(demo) {
  const err = $("#l-err");
  const okEl = $("#l-ok");
  if (err) err.classList.add("hide");
  if (okEl) okEl.classList.add("hide");
  if (demo === "admin") {
    const admin = {
      name: "Admin SAVORA",
      username: "admin",
      role: "admin",
    };
    put("savora_user", admin);
    location.href = ROUTES.admin;
    return;
  }
  if (demo === "user") {
    const demoUser = {
      name: "Demo User",
      username: "demo",
      role: "user",
    };
    put("savora_user", demoUser);
    finishAuthUI(demoUser);
    return;
  }
  const res = loginAccount({
    username: $("#l-username").value,
    password: $("#l-pass").value,
  });
  if (!res.ok) {
    err.textContent = res.error;
    err.classList.remove("hide");
    return;
  }
  okEl.textContent = "Login berhasil!";
  okEl.classList.remove("hide");
  setTimeout(() => finishAuthUI(res.user), 350);
}

function logout() {
  localStorage.removeItem("savora_user");
  if (location.pathname.includes("/pages/admin/")) {
    location.href = ROUTES.home;
    return;
  }
  renderNav();
  renderHome();
  renderMenu();
}

function track() {
  const c = ($("#tc").value || "").trim().toUpperCase(),
    o = orders().find((x) => x.code === c),
    R = $("#tr");
  if (!R) return;
  if (!o) {
    R.innerHTML = `<p class="text-terra">Kode "${esc(c) || "-"}" tidak ditemukan.</p>`;
    return;
  }
  const steps = STEPS[o.type === "delivery" ? "delivery" : "dine-in"];
  const statusCls = o.paid
    ? "bg-green-100 text-green-800"
    : "bg-amber-100 text-amber-900";
  const cashNote =
    o.pay === "tunai" && !o.paid
      ? `<div class="mt-3 bg-amber-50 border border-amber-300 text-amber-950 rounded-xl p-3 text-sm">
          <p class="font-semibold mb-0.5">Instruksi Pembayaran Tunai</p>
          <p>Silakan lakukan pembayaran tunai langsung ke kasir dengan menyebutkan nama atau nomor pesanan Anda (<b>${esc(o.code)}</b>).</p>
        </div>`
      : "";
  R.innerHTML = `<div class="grid md:grid-cols-2 gap-6">
  <div class="bg-ivory border border-line rounded-2xl p-5"><h3 class="font-bold text-lg mb-3">Ringkasan · ${esc(o.code)}</h3>${o.items.map((i) => `<div class="flex justify-between text-sm py-1"><span>${i.qty}× ${esc(i.name)}</span><span>${rp(i.qty * i.price)}</span></div>`).join("")}
  ${o.bonus ? '<div class="flex justify-between text-sm text-terra py-1"><span>Bonus</span><span>2 Air Mineral (Gratis)</span></div>' : ""}
  <div class="flex justify-between text-sm text-terra py-1"><span>Diskon</span><span>−${rp(o.disc)}</span></div><div class="flex justify-between font-bold border-t border-line mt-2 pt-2"><span>Total</span><span>${rp(o.total)}</span></div>
  <div class="mt-3 pt-3 border-t border-line flex flex-wrap items-center justify-between gap-2 text-sm">
    <span class="text-muted">Pembayaran (${esc(payLabel(o.pay))}):</span>
    <span class="px-3 py-1 rounded-full text-xs font-semibold ${statusCls}">${esc(payStatusText(o))}</span>
  </div>
  ${cashNote}</div>
  <div class="bg-ivory border border-line rounded-2xl p-5"><h3 class="font-bold text-lg mb-4">${o.type === "delivery" ? "Pengiriman" : "Dine-in · Meja " + esc(o.table)}</h3>
  <ol class="space-y-4">${steps.map((s, i) => `<li class="flex gap-3 items-center"><span class="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${i <= o.step ? "bg-jati text-white" : "bg-sand text-muted"}">${i + 1}</span><span class="${i <= o.step ? "font-semibold" : "text-muted"}">${s}</span></li>`).join("")}</ol></div></div>`;
}

function carousel() {
  const s = $("#slides");
  if (!s) return;
  const n = s.children.length,
    dots = $("#dots");
  let i = 0;
  dots.innerHTML = Array.from(
    { length: n },
    (_, k) =>
      `<button data-d="${k}" aria-label="Slide ${k + 1}" class="w-2.5 h-2.5 rounded-full bg-ivory/40"></button>`,
  ).join("");
  const go = (k) => {
    i = (k + n) % n;
    s.style.transform = `translateX(-${i * 100}%)`;
    $$("button", dots).forEach((b, j) =>
      b.classList.toggle("bg-gold", j === i),
    );
  };
  $("#prev").onclick = () => go(i - 1);
  $("#next").onclick = () => go(i + 1);
  dots.onclick = (e) => {
    if (e.target.dataset.d) go(+e.target.dataset.d);
  };
  go(0);
  setInterval(() => go(i + 1), 6000);
}

function bindContact() {
  const f = $("#cf");
  if (!f) return;
  f.onsubmit = (e) => {
    e.preventDefault();
    const name = $("#c-name").value.trim(),
      email = $("#c-mail").value.trim(),
      kind = $("#c-kind").value,
      text = $("#c-msg").value.trim();
    if (!name || !text) {
      alert("Nama dan pesan tidak boleh kosong atau hanya berisi spasi.");
      return;
    }
    put("savora_messages", [
      {
        id: Date.now(),
        name,
        email,
        kind,
        text,
        date: new Date().toISOString(),
        read: false,
      },
      ...msgs(),
    ]);
    f.reset();
    $("#c-ok").classList.remove("hide");
  };
}

function syncSpy() {
  if (location.hash === "#contact") SPY = "contact";
  else if (location.hash === "#about") SPY = "about";
  renderNav();
}
window.addEventListener("hashchange", syncSpy);
window.addEventListener("scroll", () => {
  const c = $("#contact");
  if (!c) return;
  const k = c.getBoundingClientRect().top < 200 ? "contact" : "about";
  if (k !== SPY) {
    SPY = k;
    renderNav();
  }
});
window.addEventListener("cart", () => {
  renderHome();
  renderMenu();
  renderCart();
});
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    ["auth", "cart", "pay", "ok"].forEach(closeM);
  }
});
// Sinkronisasi otomatis status pesanan jika Admin memperbarui di tab lain
window.addEventListener("storage", (e) => {
  if (e.key === "savora_orders" && $("#tc") && $("#tc").value.trim()) {
    track();
  }
});

document.addEventListener("DOMContentLoaded", () => {
  seed();
  menu();
  ensureModals();
  renderNav();
  renderFooter();
  carousel();
  renderHome();
  renderMenu();
  bindContact();
  const params = new URLSearchParams(location.search);
  const code = params.get("code");
  if (code && $("#tc")) {
    $("#tc").value = code;
    track();
  }
  const authParam = params.get("auth");
  if ((authParam === "login" || authParam === "register") && !user()) {
    openAuth(authParam);
    params.delete("auth");
    const qs = params.toString();
    history.replaceState(
      null,
      "",
      location.pathname + (qs ? "?" + qs : "") + location.hash,
    );
  }
  if (location.pathname.includes("/pages/frontend/about.html")) syncSpy();
});
