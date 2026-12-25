/* 20 fitur tambahan toko. Memakai fungsi dari app.js */
(() => {
const kotak = (judul, ...isi) => { const d = buat("div", "", "kotak"); d.append(buat("b", judul), ...isi); return d; };
function unduhFile(nama, blob) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = nama;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function bidang(label, tag = "input") {
  const e = buat(tag);
  e.setAttribute("aria-label", label);
  e.placeholder = label;
  return e;
}
const akun = $("akun");

/* 1. salin info produk + 2. bandingkan */
let banding = [];
const tampilBanding = () => {
  const isi = banding.map((p) => buat("pre", `${p.nama}\n${rupiah(p.harga)}\n${p.kategori}\n${p.keterangan || "-"}`, "baris"));
  const termurah = banding.length > 1 && banding.reduce((a, b) => (b.harga < a.harga ? b : a));
  $("isiDetail").replaceChildren(buat("h2", "Bandingkan"), ...isi,
    buat("p", termurah ? "Termurah: " + termurah.nama : "Buka produk lain lalu tekan Bandingkan.", "ket"),
    tombol("Kosongkan perbandingan", () => { banding = []; $("detail").close(); }, "polos"));
  $("tambahDetail").hidden = $("tanyaProduk").hidden = $("bagiProduk").hidden = true;
};
const detailAsli = bukaDetail;
bukaDetail = (p) => {
  $("tambahDetail").hidden = $("tanyaProduk").hidden = $("bagiProduk").hidden = false;
  detailAsli(p);
  $("isiDetail").append(
    tombol("Salin info produk", () => salinTeks(`${p.nama} - ${rupiah(p.harga)} (${CONFIG.namaToko})`, "Info tersalin"), "polos"),
    tombol("Bandingkan", () => { if (!banding.some((x) => x.nama === p.nama)) banding = [...banding, p].slice(-3); tampilBanding(); }, "polos"));
};

/* alat di atas daftar produk: 3. anggaran, 4. acak, 5. reset filter, 6. salin daftar tampil */
const anggaran = bidang("Uang saya (Rp)");
anggaran.inputMode = "numeric";
const hasilAnggaran = buat("div", "", "chip");
anggaran.oninput = () => {
  const n = angka(anggaran.value);
  const cocok = produk.filter((p) => !habis(p) && p.harga <= n).sort((a, b) => b.harga - a.harga).slice(0, 8);
  hasilAnggaran.replaceChildren(...cocok.map((p) => tombol(`${p.nama} · ${rupiah(p.harga)}`, () => bukaDetail(p))));
  if (n && !cocok.length) hasilAnggaran.append(buat("span", "Belum ada yang pas.", "ket"));
};
const alat = buat("details");
alat.append(buat("summary", "🧰 Alat belanja"), anggaran, hasilAnggaran,
  tombol("🎲 Pilihkan acak", () => { const a = produk.filter((p) => !habis(p)); if (a.length) bukaDetail(a[Math.floor(Math.random() * a.length)]); }, "polos"),
  tombol("Reset filter", () => {
    $("cari").value = $("urut").value = $("rentang").value = "";
    $("tersedia").checked = false;
    pilih = "Semua";
    pilihMerek = "";
    tampil();
  }, "polos"),
  tombol("Salin daftar yang tampil", () => {
    const nama = [...$("produk").querySelectorAll(".judul")].map((e) => e.textContent);
    salinTeks(nama.map((n) => produk.find((p) => p.nama === n)).filter(Boolean).map((p) => `${p.nama}: ${rupiah(p.harga)}`).join("\n"), "Daftar tersalin");
  }, "polos"));
$("kategori").before(alat);

/* keranjang: 7. tempel nomor, 8. rapikan nomor, 9. catatan cepat, 10. pratinjau pesan, 11. paket tersimpan */
const tempel = tombol("📋 Tempel nomor", async () => {
  try {
    const t = rapikanHP(await navigator.clipboard.readText());
    const i = keranjang.findIndex((p) => !p.isian);
    if (i < 0) return toast("Semua sudah terisi");
    if (!t || (perluHP(keranjang[i]) && !hpSah(t))) return toast("Clipboard bukan nomor HP");
    keranjang[i].isian = t;
    hitung();
    isiKeranjang();
  } catch { toast("Tidak bisa membaca clipboard"); }
}, "polos");
$("isi").after(tempel);
$("isi").addEventListener("change", (e) => {
  if (e.target.inputMode === "tel" && hpSah(e.target.value)) {
    e.target.value = rapikanHP(e.target.value);
    e.target.oninput();
  }
});
const cepat = buat("div", "", "chip");
cepat.append(...["Tolong cepat ya", "Kabari kalau sudah masuk", "Bayar nanti sore"].map((t) => tombol(t, () => ($("catatan").value = t))));
$("catatan").closest("label").after(cepat);
const pratinjau = buat("pre", "", "baris");
pratinjau.hidden = true;
$("kirim").before(tombol("👁 Pratinjau pesanan", () => {
  pratinjau.hidden = !pratinjau.hidden;
  pratinjau.textContent = keranjang.map((p, i) => `${i + 1}. ${p.nama} - ${rupiah(p.harga)}\n   ${p.isian || "(belum diisi)"}`).join("\n") +
    `\nTotal: ${rupiah(total())}\nBayar: ${$("bayar").value}${$("catatan").value ? "\nCatatan: " + $("catatan").value : ""}`;
}, "polos"), pratinjau);
const daftarPaket = buat("div");
function tampilPaket() {
  daftarPaket.replaceChildren(...daftarAman("paket").map((pk, i) => {
    const d = buat("div", "", "baris");
    d.append(buat("span", pk.nama), tombol("Pakai", () => pesanLagi(pk.barang)), tombol("Hapus", () => {
      tulis("paket", daftarAman("paket").filter((_, j) => j !== i));
      tampilPaket();
    }, "polos"));
    return d;
  }));
  if (!daftarPaket.children.length) daftarPaket.append(buat("p", "Simpan isi pesanan sebagai paket supaya bisa dipesan sekali ketuk.", "ket"));
}
$("kosongkan").before(tombol("💾 Simpan sebagai paket", () => {
  if (!keranjang.length) return toast("Pesanan masih kosong");
  const nama = (prompt("Nama paket, misalnya: Bulanan rumah") || "").trim();
  if (!nama) return;
  tulis("paket", [{ nama, barang: keranjang.map((p) => ({ nama: p.nama, isian: p.isian })) }, ...daftarAman("paket")].slice(0, 8));
  tampilPaket();
  toast("Paket disimpan di menu Akun");
}, "polos"));

/* riwayat: 12. pengingat, 13. bukti gambar, 14. salin nomor, 15. ekspor CSV */
function pengingat(r) {
  const d = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10).replace(/-/g, "");
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//toko//id", "BEGIN:VEVENT", `UID:${r.kode}@toko`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`, `DTSTART;VALUE=DATE:${d}`,
    `SUMMARY:Isi ulang di ${String(CONFIG.namaToko).replace(/[\r\n,;]/g, " ")}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  unduhFile("pengingat-isi-ulang.ics", new Blob([ics], { type: "text/calendar" }));
}
function bukti(r) {
  const baris = [CONFIG.namaToko, "Bukti pemesanan (bukan bukti bayar)", r.kode || "", r.waktu, "----------------",
    ...String(r.item).split(", "), "----------------", "Total: " + rupiah(r.total)];
  const k = document.createElement("canvas");
  k.width = 640;
  k.height = 60 + baris.length * 40;
  const c = k.getContext("2d");
  c.fillStyle = "#fff";
  c.fillRect(0, 0, k.width, k.height);
  c.fillStyle = "#000";
  c.font = "26px system-ui, sans-serif";
  baris.forEach((t, i) => c.fillText(t, 24, 56 + i * 40, 592));
  k.toBlob((b) => unduhFile("bukti-pesanan.png", b));
}
const riwayatAsli = tampilRiwayat;
tampilRiwayat = () => {
  riwayatAsli();
  const lama = daftarAman("riwayat");
  $("isiLama").querySelectorAll(".kotak").forEach((d, i) => {
    const r = lama[i];
    d.append(tombol("⏰ Ingatkan 30 hari lagi", () => pengingat(r), "polos"), tombol("🖼 Unduh bukti pesanan", () => bukti(r), "polos"));
    const nomor = (r.barang || []).map((b) => b.isian).filter(Boolean);
    if (nomor.length) d.append(tombol("Salin nomor tujuan", () => salinTeks([...new Set(nomor)].join(", "), "Nomor tersalin"), "polos"));
  });
  if (lama.length) $("isiLama").append(tombol("Ekspor riwayat (CSV)", () => {
    const aman = (v) => '"' + String(v ?? "").replace(/^[=+\-@]/, "'$&").replace(/"/g, '""') + '"';
    unduhFile("riwayat.csv", new Blob([["kode,waktu,item,total", ...lama.map((r) => [r.kode, r.waktu, r.item, r.total].map(aman).join(","))].join("\n")]));
  }, "polos"));
};

/* akun: 16. statistik, 17. hitam pekat, 18. kartu mungil, 19. cadangkan data, 20. hapus data */
const statistik = buat("p", "", "ket");
function tampilStat() {
  const kini = new Date().toLocaleDateString("id-ID", { month: "numeric", year: "numeric" });
  const bulan = daftarAman("riwayat").filter((r) => {
    const m = String(r.waktu).match(/^\d+\/(\d+)\/(\d+)/);
    return m && `${+m[1]}/${m[2]}` === kini;
  });
  statistik.textContent = `${bulan.length} pesanan bulan ini, total ${rupiah(bulan.reduce((t, r) => t + r.total, 0))} (dari 10 riwayat terakhir di HP ini).`;
}
const centang = (teks, kunci, attr) => {
  const l = buat("label"), c = buat("input");
  c.type = "checkbox";
  c.checked = !!baca(kunci, false);
  const pakai = () => document.documentElement.toggleAttribute(attr, c.checked);
  c.onchange = () => { tulis(kunci, c.checked); pakai(); };
  pakai();
  l.append(c, " " + teks);
  return l;
};
const KUNCI = ["favorit", "kontak", "paket", "riwayat"];
const berkas = buat("input");
berkas.type = "file";
berkas.accept = ".json";
berkas.setAttribute("aria-label", "Pulihkan data saya");
berkas.onchange = async () => {
  try {
    const d = JSON.parse(await berkas.files[0].text());
    if (!KUNCI.every((k) => Array.isArray(d[k]))) throw new Error();
    if (!confirm("Ganti data di HP ini dengan isi file?")) return;
    KUNCI.forEach((k) => tulis(k, d[k]));
    location.reload();
  } catch { toast("File tidak cocok"); }
};
akun.append(
  kotak("Statistik belanja", statistik),
  kotak("Paket tersimpan", daftarPaket),
  kotak("Tampilan tambahan", centang("Mode hitam pekat (saat tema gelap)", "pekat", "data-pekat"), centang("Kartu mungil", "mungil", "data-mungil")),
  kotak("Data saya", tombol("Cadangkan data saya", () => unduhFile("data-saya.json", new Blob([JSON.stringify(Object.fromEntries(KUNCI.map((k) => [k, daftarAman(k)])))])), "polos"),
    buat("small", "Pulihkan dari file:", "ket"), berkas,
    tombol("Hapus semua data saya", () => {
      if (!confirm("Hapus riwayat, favorit, buku nomor, dan paket di HP ini?")) return;
      [...KUNCI, "keranjang", "dilihat", "cariLama"].forEach((k) => tulis(k, []));
      location.reload();
    }, "polos")));
const halamanAsli = bukaHalaman;
document.querySelectorAll(".menu button").forEach((b) => (b.onclick = () => {
  halamanAsli(b.dataset.hal);
  if (b.dataset.hal === "akun") { tampilStat(); tampilPaket(); }
}));
})();

/* hitung mundur sampai toko buka */
if (CONFIG.jamBuka && CONFIG.jamTutup && $("status").textContent.startsWith("🔴")) {
  const [j, m] = CONFIG.jamBuka.split(":").map(Number);
  const buka = new Date();
  buka.setHours(j, m, 0, 0);
  if (buka <= new Date()) buka.setDate(buka.getDate() + 1);
  const menit = Math.ceil((buka - Date.now()) / 60000);
  $("status").textContent += ` · buka ${Math.floor(menit / 60)} jam ${menit % 60} menit lagi`;
}
