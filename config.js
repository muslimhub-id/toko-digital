// Ubah bagian ini untuk tiap pembeli
const CONFIG = {
  namaToko: "Toko Digital Demo",
  slogan: "Voucher game, pulsa, dan paket data",
  nomorWA: "6281234567890",   // awali 62, tanpa + atau 0
  warna: "#0f766e",
  // Cara bayar yang muncul di pesanan (ganti dengan milik penjual)
  pembayaran: [
    { nama: "DANA", info: "0812-3456-7890 a.n. Nama Penjual" },
    { nama: "Transfer Bank", info: "Nomor rekening dikirim lewat chat" },
    { nama: "QRIS", info: "Scan gambar QRIS di bawah", gambar: "" }  // isi: "qris.png"
  ],
  // Kosongkan untuk pakai produk.csv. Atau isi link CSV Google Sheets.
  sheetCSV: ""
};
