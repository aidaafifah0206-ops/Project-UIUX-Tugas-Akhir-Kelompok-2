// Halaman Admin: Kelola Data Menu (pages/admin/menu.html)
function renderMenuTab() {
  const container = $("#t-menu");
  if (!container) return;

  container.innerHTML = `
    <div class="row">
      <div class="col-lg-4">
        <div class="card card-primary card-outline">
          <div class="card-header"><h3 class="card-title">Form Tambah / Edit Menu</h3></div>
          <div class="card-body">
            <input type="hidden" id="m-id">
            <div class="form-group">
              <label>Nama Menu</label>
              <input id="m-name" class="form-control" placeholder="Contoh: Rawon">
            </div>
            <div class="form-row">
              <div class="form-group col-6">
                <label>Kategori</label>
                <select id="m-cat" class="form-control">
                  <option value="makanan">Makanan</option>
                  <option value="minuman">Minuman</option>
                </select>
              </div>
              <div class="form-group col-6">
                <label>Harga (Rp)</label>
                <input id="m-price" type="number" class="form-control" placeholder="35000">
              </div>
            </div>
            <div class="form-group">
              <label>URL / Path Foto (opsional)</label>
              <input id="m-img" class="form-control" placeholder="assets/img/Rawon.jpg" oninput="prevImg()">
            </div>
            <div id="m-prev" class="mb-3 rounded border border-dashed bg-white d-flex align-items-center justify-content-center text-muted small menu-preview-box">Preview Foto</div>
            <div class="form-group">
              <label>Deskripsi Singkat</label>
              <textarea id="m-desc" rows="2" class="form-control"></textarea>
            </div>
          </div>
          <div class="card-footer d-flex">
            <button type="button" onclick="saveM()" class="btn btn-primary flex-fill mr-2"><i class="fas fa-save"></i> Simpan Menu</button>
            <button type="button" onclick="clearM()" class="btn btn-outline-secondary">Reset</button>
          </div>
        </div>
      </div>

      <div class="col-lg-8">
        <div class="card card-primary card-outline">
          <div class="card-header d-flex flex-wrap justify-content-between align-items-center">
            <h3 class="card-title">Daftar Menu</h3>
            <div class="form-inline mt-2 mt-md-0">
              <input id="s-menu" oninput="listMenu()" class="form-control form-control-sm mr-2 mb-1" placeholder="Cari menu...">
              <select id="f-cat" onchange="listMenu()" class="form-control form-control-sm mb-1">
                <option value="all">Semua</option>
                <option value="makanan">Makanan</option>
                <option value="minuman">Minuman</option>
              </select>
            </div>
          </div>
          <div id="ml" class="card-body table-responsive p-0"></div>
        </div>
      </div>
    </div>`;
  listMenu();
}

function prevImg() {
  const inp = $("#m-img"),
    preview = $("#m-prev");
  if (!inp || !preview) return;
  const u = inp.value.trim();
  if (!u) {
    preview.textContent = "Preview Foto";
    return;
  }
  const src = imgUrl(u);
  preview.innerHTML = `<img src="${esc(src)}" class="w-100 h-100 menu-preview-img" onerror="this.parentElement.textContent='Foto tidak ditemukan'">`;
}

function listMenu() {
  const listEl = $("#ml");
  if (!listEl) return;
  const q = ($("#s-menu")?.value || "").toLowerCase(),
    c = $("#f-cat")?.value || "all";
  const items = menu().filter(
    (m) => m.name.toLowerCase().includes(q) && (c === "all" || m.cat === c),
  );
  listEl.innerHTML = `
    <table class="table table-hover mb-0">
      <thead><tr><th>Foto</th><th>Nama Menu</th><th>Kategori</th><th>Harga</th><th class="text-right">Aksi</th></tr></thead>
      <tbody>
        ${
          items
            .map((m) => {
              const src = imgUrl(m.img);
              return `<tr>
            <td>${src ? `<img src="${esc(src)}" class="img-th" onerror="this.remove()">` : ""}</td>
            <td class="font-weight-bold">${esc(m.name)}</td>
            <td class="text-capitalize text-muted">${esc(m.cat)}</td>
            <td>${rp(m.price)}</td>
            <td class="text-right text-nowrap">
              <button type="button" onclick="editM(${m.id})" class="btn btn-sm btn-outline-primary"><i class="fas fa-edit"></i> Edit</button>
              <button type="button" onclick="delM(${m.id})" class="btn btn-sm btn-outline-danger"><i class="fas fa-trash"></i></button>
            </td>
          </tr>`;
            })
            .join("") ||
          '<tr><td colspan="5" class="text-center text-muted py-4">Menu tidak ditemukan.</td></tr>'
        }
      </tbody>
    </table>`;
}

function editM(id) {
  const m = menu().find((x) => x.id === id);
  if (!m || !$("#m-id")) return;
  $("#m-id").value = m.id;
  $("#m-name").value = m.name;
  $("#m-cat").value = m.cat;
  $("#m-price").value = m.price;
  $("#m-img").value = m.img || "";
  $("#m-desc").value = m.desc || "";
  prevImg();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function clearM() {
  ["m-id", "m-name", "m-price", "m-img", "m-desc"].forEach((i) => {
    const el = $("#" + i);
    if (el) el.value = "";
  });
  prevImg();
}

function saveM() {
  if (!$("#m-id")) return;
  const id = +$("#m-id").value,
    d = {
      name: $("#m-name").value.trim(),
      cat: $("#m-cat").value,
      price: +$("#m-price").value,
      img: $("#m-img").value.trim(),
      desc: $("#m-desc").value.trim(),
    };
  if (!d.name) return alert("Nama menu wajib diisi.");
  if (!Number.isFinite(d.price) || d.price <= 0)
    return alert("Harga harus berupa angka lebih dari 0.");
  let l = menu();
  if (id) l = l.map((m) => (m.id === id ? { ...m, ...d } : m));
  else {
    d.id = Math.max(0, ...l.map((m) => m.id)) + 1;
    l.push(d);
  }
  put("savora_menu", l);
  clearM();
  listMenu();
}

function delM(id) {
  if (!confirm("Hapus menu ini?")) return;
  put(
    "savora_menu",
    menu().filter((m) => m.id !== id),
  );
  listMenu();
}

initAdminPage(renderMenuTab);
