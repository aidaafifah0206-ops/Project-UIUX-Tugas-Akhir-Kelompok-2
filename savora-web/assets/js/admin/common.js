// Helper & proteksi bersama untuk semua halaman Panel Admin SAVORA
(function () {
  if (!user() || user().role !== "admin") {
    location.href = "../frontend/index.html";
  }
})();

const svc = (x) =>
  x.type === "delivery" ? "Delivery" : "Dine-in · Meja " + esc(x.table);

const fmtDate = (iso) => {
  try {
    return new Date(iso).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "-";
  }
};

function initAdminPage(onRender) {
  const safeRender = () => {
    if (typeof onRender === "function") onRender();
  };

  document.addEventListener("DOMContentLoaded", () => {
    $$("[data-admin-logout]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        logout();
      });
    });
    safeRender();
  });

  // Sinkronisasi otomatis jika ada pesanan baru/perubahan dari tab lain
  window.addEventListener("storage", (e) => {
    if (
      e.key === "savora_orders" ||
      e.key === "savora_messages" ||
      e.key === "savora_menu"
    ) {
      safeRender();
    }
  });
}
