// Halaman Admin: Kelola Data Pesanan (pages/admin/orders.html)
let ordFilter = "all";
let draftItems = [];

function renderOrdersTab() {
  const container = $("#t-orders");
  if (!container) return;

  container.innerHTML = `
    <div class="row">
      <div class="col-lg-5">
        <div class="card card-primary card-outline">
          <div class="card-header"><h3 class="card-title">Tambah Pesanan Manual</h3></div>
          <div class="card-body">
            <div class="form-row">
              <div class="form-group col-6">
                <label>Nama Pemesan</label>
                <input id="o-name" class="form-control" placeholder="Nama">
              </div>
              <div class="form-group col-6">
                <label>Layanan</label>
                <select id="o-type" class="form-control" onchange="oTy()">
                  <option value="dine-in">Dine-in</option>
                  <option value="delivery">Delivery</option>
                </select>
              </div>
            </div>
            <div class="form-group" id="o-meja">
              <label>Nomor Meja</label>
              <input id="o-table" class="form-control" placeholder="Contoh: 5">
            </div>
            <div class="d-none" id="o-alamat">
              <div class="form-group"><label>Nomor HP</label><input id="o-phone" class="form-control"></div>
              <div class="form-group"><label>Alamat Lengkap</label><textarea id="o-addr" rows="2" class="form-control"></textarea></div>
            </div>
            <div class="form-row">
              <div class="form-group col-6">
                <label>Pembayaran</label>
                <select id="o-pay" class="form-control">
                  <option value="tunai">Tunai (Bayar di Kasir)</option>
                  <option value="transfer">Transfer Bank</option>
                  <option value="qris">QRIS</option>
                </select>
              </div>
              <div class="form-group col-6 d-flex align-items-end">
                <div class="custom-control custom-checkbox mb-2">
                  <input type="checkbox" class="custom-control-input" id="o-paid">
                  <label class="custom-control-label" for="o-paid">Sudah dibayar (Lunas)</label>
                </div>
              </div>
            </div>
            <label>Tambah Item</label>
            <div class="input-group mb-2">
              <select id="o-menu" class="form-control">
                ${menu()
                  .map(
                    (m) =>
                      `<option value="${m.id}">${esc(m.name)} — ${rp(m.price)}</option>`,
                  )
                  .join("")}
              </select>
              <input id="o-qty" type="number" min="1" value="1" class="form-control order-qty-input">
              <div class="input-group-append">
                <button type="button" onclick="addDraft()" class="btn btn-outline-primary">Tambah</button>
              </div>
            </div>
            <ul id="o-items" class="list-group mb-2"></ul>
          </div>
          <div class="card-footer">
            <button type="button" onclick="saveOrder()" class="btn btn-primary btn-block"><i class="fas fa-plus"></i> Simpan Pesanan</button>
          </div>
        </div>
      </div>

      <div class="col-lg-7">
        <div class="card card-primary card-outline">
          <div class="card-header"><h3 class="card-title">Update Status Pesanan</h3></div>
          <div class="card-body">
            <div class="form-row align-items-end">
              <div class="form-group col-md-4 mb-2">
                <label>Kode Pesanan</label>
                <input id="q-code" class="form-control" placeholder="SVR-...">
              </div>
              <div class="form-group col-md-5 mb-2">
                <label>Status Baru</label>
                <select id="q-step" class="form-control">
                  <option value="0">1. Pesanan Diterima</option>
                  <option value="1">2. Sedang Dimasak</option>
                  <option value="2">3. Diantar / Menuju Lokasi</option>
                  <option value="3">4. Selesai / Tiba</option>
                </select>
              </div>
              <div class="form-group col-md-3 mb-2">
                <button type="button" onclick="quickUpdate()" class="btn btn-primary btn-block">Update</button>
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header d-flex flex-wrap justify-content-between align-items-center">
            <h3 class="card-title">Daftar Pesanan</h3>
            <div class="d-flex flex-wrap mt-2 mt-md-0">
              <input id="s-ord" oninput="listOrders()" class="form-control form-control-sm mr-2 mb-1 order-search-input" placeholder="Cari kode / nama...">
              <div class="btn-group btn-group-sm mb-1">
                ${[
                  ["all", "Semua"],
                  ["dine-in", "Dine-in"],
                  ["delivery", "Delivery"],
                ]
                  .map(
                    ([k, lbl]) =>
                      `<button type="button" data-k="${k}" onclick="setOrdFilter('${k}')" class="btn btn-outline-primary ofb ${ordFilter === k ? "active" : ""}">${lbl}</button>`,
                  )
                  .join("")}
              </div>
            </div>
          </div>
          <div id="ol" class="card-body table-responsive p-0"></div>
        </div>
      </div>
    </div>`;
  drawDraft();
  listOrders();
}

function oTy() {
  if (!$("#o-type")) return;
  const d = $("#o-type").value === "delivery";
  $("#o-meja")?.classList.toggle("d-none", d);
  $("#o-alamat")?.classList.toggle("d-none", !d);
  syncPayOptions($("#o-pay"), d);
}

function addDraft() {
  if (!$("#o-menu")) return;
  const m = menu().find((x) => x.id === +$("#o-menu").value);
  const qty = Math.max(1, +$("#o-qty").value || 1);
  if (!m) return;
  const ex = draftItems.find((i) => i.name === m.name);
  if (ex) ex.qty += qty;
  else draftItems.push({ name: m.name, qty, price: m.price });
  drawDraft();
}

function rmDraft(k) {
  draftItems.splice(k, 1);
  drawDraft();
}

function drawDraft() {
  const el = $("#o-items");
  if (!el) return;
  el.innerHTML =
    draftItems
      .map(
        (i, k) => `
      <li class="list-group-item d-flex justify-content-between align-items-center py-2">
        <span>${i.qty}× ${esc(i.name)}</span>
        <span><span class="mr-2 font-weight-bold">${rp(i.qty * i.price)}</span>
        <button type="button" onclick="rmDraft(${k})" class="btn btn-sm btn-outline-danger py-0">×</button></span>
      </li>`,
      )
      .join("") ||
    '<li class="list-group-item text-muted small">Belum ada item.</li>';
}

function saveOrder() {
  if (!$("#o-name")) return;
  const name = $("#o-name").value.trim(),
    type = $("#o-type").value;
  const table = $("#o-table").value.trim(),
    phone = $("#o-phone").value.trim(),
    address = $("#o-addr").value.trim();
  if (!name) return alert("Nama pemesan wajib diisi.");
  if (!draftItems.length) return alert("Tambahkan minimal satu item.");
  if (type === "dine-in" && !table) return alert("Nomor meja wajib diisi.");
  if (type === "delivery" && (!phone || !address))
    return alert("Nomor HP dan alamat wajib diisi.");

  const sub = draftItems.reduce((a, i) => a + i.qty * i.price, 0);
  const n = draftItems.reduce((a, i) => a + i.qty, 0);
  const disc = n >= 3 ? Math.round(sub * 0.1) : 0;
  const bonus = n >= 5 ? 2 : 0;
  const paid = $("#o-paid").checked;
  const pay = $("#o-pay").value;
  if (type === "delivery" && pay === "tunai")
    return alert(
      "Pembayaran tunai tidak tersedia untuk Delivery. Pilih Transfer Bank atau QRIS.",
    );
  const status = paid
    ? "Sudah Bayar / Lunas"
    : pay === "tunai"
      ? "Menunggu Pembayaran di Kasir"
      : "Belum Bayar";
  const code = "SVR-" + Math.random().toString(36).slice(2, 8).toUpperCase();

  put("savora_orders", [
    {
      code,
      type,
      name,
      phone,
      address,
      table,
      pay,
      items: draftItems.map((i) => ({ ...i })),
      sub,
      disc,
      bonus,
      total: sub - disc,
      paid,
      status,
      step: 0,
      date: new Date().toISOString(),
    },
    ...orders(),
  ]);
  draftItems = [];
  alert("Pesanan " + code + " tersimpan.");
  renderOrdersTab();
}

function quickUpdate() {
  if (!$("#q-code")) return;
  const c = ($("#q-code").value || "").trim().toUpperCase(),
    s = +$("#q-step").value;
  if (!orders().some((o) => o.code === c))
    return alert("Kode pesanan tidak ditemukan.");
  setStep(c, s);
  $("#q-code").value = "";
}

function setOrdFilter(k) {
  ordFilter = k;
  $$(".ofb").forEach((b) => b.classList.toggle("active", b.dataset.k === k));
  listOrders();
}

function listOrders() {
  const listEl = $("#ol");
  if (!listEl) return;
  const q = ($("#s-ord")?.value || "").trim().toUpperCase();
  const rows = orders().filter(
    (o) =>
      (ordFilter === "all" || o.type === ordFilter) &&
      (o.code.toUpperCase().includes(q) || o.name.toUpperCase().includes(q)),
  );
  listEl.innerHTML = `
    <table class="table table-hover text-nowrap mb-0">
      <thead><tr><th>Kode</th><th>Pemesan</th><th>Layanan</th><th>Total</th><th>Status Pembayaran</th><th>Status Tracker</th><th class="text-right">Aksi</th></tr></thead>
      <tbody>
        ${
          rows
            .map(
              (o) => `
          <tr>
            <td class="font-weight-bold text-terra">${esc(o.code)}</td>
            <td>${esc(o.name)}</td>
            <td class="text-muted">${svc(o)}</td>
            <td><b>${rp(o.total)}</b><br><small class="text-muted">${esc(payLabel(o.pay))}</small></td>
            <td>
              <span class="badge ${o.paid ? "badge-paid" : "badge-pending"} px-2 py-1">${esc(payStatusText(o))}</span>
            </td>
            <td>
              <select onchange="setStep('${o.code}', this.value)" class="form-control form-control-sm order-step-select">
                ${STEPS[o.type].map((s, i) => `<option value="${i}" ${i === o.step ? "selected" : ""}>${s}</option>`).join("")}
              </select>
            </td>
            <td class="text-right text-nowrap">
              ${
                o.paid
                  ? `<button type="button" onclick="setPaid('${o.code}', false)" class="btn btn-sm btn-outline-secondary mr-1" title="Kembalikan ke belum bayar"><i class="fas fa-undo"></i> Belum Bayar</button>`
                  : `<button type="button" onclick="setPaid('${o.code}', true)" class="btn btn-sm btn-primary mr-1" title="Tandai sudah bayar / lunas"><i class="fas fa-check"></i> Tandai Lunas</button>`
              }
              <button type="button" onclick="delOrder('${o.code}')" class="btn btn-sm btn-outline-danger" title="Hapus pesanan"><i class="fas fa-trash"></i></button>
            </td>
          </tr>`,
            )
            .join("") ||
          '<tr><td colspan="7" class="text-center text-muted py-4">Belum ada pesanan.</td></tr>'
        }
      </tbody>
    </table>`;
}

function setPaid(code, isPaid) {
  put(
    "savora_orders",
    orders().map((o) => {
      if (o.code !== code) return o;
      const status = isPaid
        ? "Sudah Bayar / Lunas"
        : o.pay === "tunai"
          ? "Menunggu Pembayaran di Kasir"
          : "Belum Bayar";
      return { ...o, paid: !!isPaid, status };
    }),
  );
  listOrders();
}

function setStep(code, v) {
  put(
    "savora_orders",
    orders().map((o) => (o.code === code ? { ...o, step: +v } : o)),
  );
  listOrders();
}

function delOrder(code) {
  if (!confirm("Hapus pesanan " + code + "?")) return;
  put(
    "savora_orders",
    orders().filter((o) => o.code !== code),
  );
  listOrders();
}

initAdminPage(renderOrdersTab);
