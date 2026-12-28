# SAVORA - Every Flavor, One Destination

## Fitur

### Halaman Pelanggan (`pages/frontend/`)

- **Keranjang & Checkout**: pilihan dine-in atau delivery, serta metode pembayaran tunai, transfer bank, atau QRIS.
- **Lacak Pesanan**: pelacakan status dengan kode pesanan.
- **About & Contact**: profil restoran dan form kritik, saran, atau reservasi.

### Panel Admin (`pages/admin/`)

- **Dashboard**: ringkasan pendapatan, jumlah pesanan, pesan belum dibaca, dan menu terlaris.
- **Kelola Menu**: tambah, ubah, hapus, dan cari menu.
- **Kelola Pesanan**: perbarui status pesanan dan pembayaran.
- **Pesan & Pelanggan**: tindak lanjut pesan masuk dari form kontak.

## Struktur Folder

```text
Project-UIUX-Tugas-Akhir-Kelompok-2/
├── .gitignore
├── README.md
├── .vscode/
│   └── settings.json
└── savora-web/
    ├── index.html          # Redirect ke halaman beranda
    ├── assets/
    │   ├── css/            # style.css, admin.css, redirect.css
    │   ├── img/            # Foto menu, banner, logo, dan video demo (pesan_savora.mp4)
    │   └── js/
    │       ├── data.js     # Data menu awal dan konstanta STEPS
    │       ├── app.js      # Logika utama halaman pelanggan
    │       ├── redirect.js # Pengalihan otomatis
    │       ├── tailwind-config.js # Konfigurasi warna Tailwind
    │       └── admin/      # Logika panel admin
    └── pages/
        ├── frontend/       # index, menu, about, tracking
        ├── admin/          # index, menu, orders, messages
        └── auth/           # login, register (redirect)
```
## Cara Menjalankan

1. Buka folder `savora-web` di VS Code.
2. Instal ekstensi **Live Server**.
3. Klik kanan `savora-web/index.html`, lalu pilih **Open with Live Server**. Konfigurasi port ada di `.vscode/settings.json` (port 5503).
4. Koneksi internet diperlukan untuk memuat Tailwind CSS, jQuery, Bootstrap, dan AdminLTE dari CDN.

## Akun Demo

| Peran | Username                                                      | Password   |
| :---- | :------------------------------------------------------------ | :--------- |
| Admin | `admin`                                                       | `admin123` |
| User  | Daftar lewat form Register, atau gunakan tombol **Demo User** | -          |

## Catatan Penting: Simulasi Frontend Tanpa Server

Proyek ini tidak memiliki backend maupun database. Seluruh data disimpan di `localStorage` browser.

- **Login, register, dan hak akses admin hanya simulasi.** Tidak ada verifikasi di server. Siapa pun dapat memanipulasi `localStorage` untuk menjadi admin.
- **Password disimpan dalam teks biasa** di `localStorage`. Jangan gunakan password akun asli di perangkat yang tidak Anda percaya.
- **Data bersifat lokal per browser.** Pesanan, menu, dan pesan yang dibuat di satu perangkat tidak terlihat di perangkat lain.
- **Pembayaran QRIS dan transfer bank hanya tampilan.** Tidak ada transaksi nyata yang diproses.

Untuk penggunaan produksi, diperlukan backend dengan autentikasi yang aman (misalnya hashing password, token sesi, dan validasi di sisi server).

## Teknologi

- HTML5, CSS3, JavaScript (vanilla)
- Tailwind CSS (CDN)
- Bootstrap 4 dan AdminLTE 3 untuk panel admin (CDN)

## Live Demo & Video Demonstrasi

- **Website (Vercel):** [https://project-uiux-tugas-akhir-kelompok-2.vercel.app](https://project-uiux-tugas-akhir-kelompok-2.vercel.app)
- **Video Demo Lengkap (`demo_savora.mp4`):** [Tonton Video di Google Drive](https://drive.google.com/drive/folders/1Who-ENKEaTTDrVgddmdH6i1q0bmkCNMb?usp=drive_link)

> Video demo menampilkan alur lengkap penggunaan website **SAVORA**, mulai dari eksplorasi beranda, login/register, pemilihan menu, checkout (Dine-in & Delivery), pembayaran, pelacakan pesanan, halaman About & Contact, hingga pengelolaan data di Panel Admin.
