// Halaman Admin: Pesan & Pelanggan (pages/admin/messages.html)
function renderMsgsTab() {
  const container = $("#t-msgs");
  if (!container) return;

  container.innerHTML = `
    <div class="row">
      <div class="col-lg-6">
        <div class="card card-primary card-outline">
          <div class="card-header"><h3 class="card-title">Catat Pesan Baru</h3></div>
          <div class="card-body">
            <div class="form-row">
              <div class="form-group col-6"><label>Nama</label><input id="n-name" class="form-control"></div>
              <div class="form-group col-6"><label>Email</label><input id="n-mail" type="email" class="form-control"></div>
            </div>
            <div class="form-group">
              <label>Jenis</label>
              <select id="n-kind" class="form-control"><option>Kritik &amp; Saran</option><option>Reservasi</option></select>
            </div>
            <div class="form-group"><label>Isi Pesan</label><textarea id="n-text" rows="2" class="form-control"></textarea></div>
          </div>
          <div class="card-footer">
            <button type="button" onclick="saveMsgNew()" class="btn btn-primary"><i class="fas fa-plus"></i> Simpan Pesan</button>
          </div>
        </div>
      </div>

      <div class="col-lg-6">
        <div class="card card-primary card-outline">
          <div class="card-header"><h3 class="card-title">Balas / Catat Tindak Lanjut</h3></div>
          <div class="card-body">
            <input type="hidden" id="reply-id">
            <div class="form-row">
              <div class="form-group col-6"><label>Nama Pengirim</label><input id="reply-name" class="form-control" readonly placeholder="Pilih pesan di tabel"></div>
              <div class="form-group col-6"><label>Subjek</label><input id="reply-kind" class="form-control" readonly placeholder="-"></div>
            </div>
            <div class="form-group"><label>Catatan Admin</label><textarea id="reply-note" rows="2" class="form-control" placeholder="Tulis catatan atau balasan..."></textarea></div>
          </div>
          <div class="card-footer d-flex">
            <button type="button" onclick="saveNote()" class="btn btn-primary mr-2">Simpan</button>
            <button type="button" onclick="clearNote()" class="btn btn-outline-secondary">Reset</button>
          </div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header d-flex flex-wrap justify-content-between align-items-center">
        <h3 class="card-title">Daftar Pesan &amp; Pelanggan</h3>
        <input id="s-msg" oninput="listMsgs()" class="form-control form-control-sm mt-2 mt-md-0 msg-search-input" placeholder="Cari nama / isi pesan...">
      </div>
      <div id="msl" class="card-body table-responsive p-0"></div>
    </div>`;
  listMsgs();
}

function saveMsgNew() {
  if (!$("#n-name")) return;
  const name = $("#n-name").value.trim(),
    text = $("#n-text").value.trim();
  if (!name || !text) return alert("Nama dan isi pesan wajib diisi.");
  put("savora_messages", [
    {
      id: Date.now(),
      name,
      email: $("#n-mail").value.trim(),
      kind: $("#n-kind").value,
      text,
      date: new Date().toISOString(),
      read: false,
    },
    ...msgs(),
  ]);
  renderMsgsTab();
}

function pickMsg(id) {
  const m = msgs().find((x) => x.id === id);
  if (!m || !$("#reply-id")) return;
  $("#reply-id").value = m.id;
  $("#reply-name").value = m.name;
  $("#reply-kind").value = m.kind;
  $("#reply-note").value = m.note || "";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function clearNote() {
  ["reply-id", "reply-name", "reply-kind", "reply-note"].forEach((i) => {
    const el = $("#" + i);
    if (el) el.value = "";
  });
}

function saveNote() {
  if (!$("#reply-id")) return;
  const id = +$("#reply-id").value;
  if (!id) return alert("Pilih pesan terlebih dahulu.");
  put(
    "savora_messages",
    msgs().map((m) =>
      m.id === id ? { ...m, note: $("#reply-note").value.trim(), read: true } : m,
    ),
  );
  clearNote();
  listMsgs();
}

function listMsgs() {
  const listEl = $("#msl");
  if (!listEl) return;
  const q = ($("#s-msg")?.value || "").toLowerCase();
  const rows = msgs().filter((m) =>
    (m.name + m.text + (m.email || "")).toLowerCase().includes(q),
  );
  listEl.innerHTML = `
    <table class="table table-hover mb-0">
      <thead><tr><th>Tanggal</th><th>Nama</th><th>Isi Pesan</th><th>Status</th><th class="text-right">Aksi</th></tr></thead>
      <tbody>
        ${
          rows
            .map(
              (m) => `
          <tr class="${m.read ? "" : "row-unread"}">
            <td class="text-nowrap small text-muted">${fmtDate(m.date)}</td>
            <td><b>${esc(m.name)}</b><div class="small text-muted">${esc(m.email || "")}</div></td>
            <td>${esc(m.text)}${m.note ? `<div class="small text-terra mt-1">Catatan: ${esc(m.note)}</div>` : ""}</td>
            <td><span class="badge ${m.read ? "badge-paid" : "badge-new"} px-2 py-1">${m.read ? "Dibaca" : "Baru"}</span></td>
            <td class="text-right text-nowrap">
              <button type="button" onclick="pickMsg(${m.id})" class="btn btn-sm btn-outline-primary">Tindak Lanjut</button>
              <button type="button" onclick="readM(${m.id})" class="btn btn-sm btn-outline-secondary">${m.read ? "Tandai Baru" : "Tandai Dibaca"}</button>
              <button type="button" onclick="delMsg(${m.id})" class="btn btn-sm btn-outline-danger"><i class="fas fa-trash"></i></button>
            </td>
          </tr>`,
            )
            .join("") ||
          '<tr><td colspan="5" class="text-center text-muted py-4">Belum ada pesan.</td></tr>'
        }
      </tbody>
    </table>`;
}

function readM(id) {
  put(
    "savora_messages",
    msgs().map((m) => (m.id === id ? { ...m, read: !m.read } : m)),
  );
  listMsgs();
}

function delMsg(id) {
  if (!confirm("Hapus pesan ini?")) return;
  put(
    "savora_messages",
    msgs().filter((m) => m.id !== id),
  );
  listMsgs();
}

initAdminPage(renderMsgsTab);
