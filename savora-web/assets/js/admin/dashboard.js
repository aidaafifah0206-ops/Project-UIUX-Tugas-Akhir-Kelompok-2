// Halaman Admin: Dashboard (pages/admin/index.html)
function renderDash() {
  const container = $("#t-dash");
  if (!container) return;

  const o = orders(),
    rev = o.filter((x) => x.paid).reduce((a, x) => a + x.total, 0),
    unread = msgs().filter((m) => !m.read).length;

  const counts = {};
  o.forEach((ord) =>
    (ord.items || []).forEach((it) => {
      counts[it.name] = (counts[it.name] || 0) + it.qty;
    }),
  );
  const top = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const maxTop = top[0]?.[1] || 1;

  const statBox = (cls, icon, val, lbl) => `
    <div class="col-lg-3 col-6">
      <div class="small-box ${cls}">
        <div class="inner"><h3>${val}</h3><p>${lbl}</p></div>
        <div class="icon"><i class="fas ${icon}"></i></div>
      </div>
    </div>`;

  container.innerHTML = `
    <div class="row">
      ${statBox("bg-info", "fa-receipt", o.length, "Total Pesanan")}
      ${statBox("bg-success", "fa-wallet", rp(rev), "Pendapatan (Lunas)")}
      ${statBox("bg-warning", "fa-utensils", menu().length, "Total Menu")}
      ${statBox("bg-danger", "fa-envelope", unread, "Pesan Belum Dibaca")}
    </div>
    <div class="row">
      <div class="col-lg-8">
        <div class="card card-primary card-outline">
          <div class="card-header d-flex justify-content-between align-items-center">
            <h3 class="card-title">Pesanan Terbaru Masuk</h3>
            <a href="orders.html" class="btn btn-sm btn-outline-primary">Lihat Semua</a>
          </div>
          <div class="card-body table-responsive p-0">
            <table class="table table-hover text-nowrap mb-0">
              <thead><tr><th>Kode</th><th>Nama Pemesan</th><th>Layanan</th><th>Total</th><th>Status</th></tr></thead>
              <tbody>
                ${
                  o
                    .slice(0, 5)
                    .map(
                      (x) => `
                  <tr>
                    <td class="font-weight-bold text-terra">${esc(x.code)}</td>
                    <td>${esc(x.name)}</td>
                    <td class="text-muted">${svc(x)}</td>
                    <td class="font-weight-bold">${rp(x.total)}</td>
                    <td><span class="badge ${x.paid ? "badge-paid" : "badge-pending"} px-2 py-1">${esc(payStatusText(x))}</span></td>
                  </tr>`,
                    )
                    .join("") ||
                  '<tr><td colspan="5" class="text-center text-muted py-4">Belum ada pesanan.</td></tr>'
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <div class="col-lg-4">
        <div class="card card-primary card-outline">
          <div class="card-header"><h3 class="card-title">Menu Paling Laris</h3></div>
          <div class="card-body">
            ${
              top.length
                ? top
                    .map(
                      ([name, qty], i) => `
              <div class="mb-3">
                <div class="d-flex justify-content-between small mb-1">
                  <span class="font-weight-bold">${i + 1}. ${esc(name)}</span>
                  <span class="text-muted">${qty} terjual</span>
                </div>
                <div class="progress progress-xs"><div class="progress-bar bg-terra" style="width:${(qty / maxTop) * 100}%"></div></div>
              </div>`,
                    )
                    .join("")
                : '<p class="text-muted small mb-0">Belum ada data penjualan.</p>'
            }
          </div>
        </div>
      </div>
    </div>`;
}

initAdminPage(renderDash);
