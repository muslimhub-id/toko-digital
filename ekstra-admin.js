/* 20 alat tambahan admin. Memakai fungsi dari admin.html */
(() => {
const wadah = $("alat");
wadah.addEventListener("input", (e) => e.stopPropagation());
const simpanLokal = (k, v) => { try { localStorage.setItem(k + ":" + location.pathname, JSON.stringify(v)); return true; } catch { return false; } };
const bacaLokal = (k, awal) => { try { return JSON.parse(localStorage.getItem(k + ":" + location.pathname)) ?? awal; } catch { return awal; } };
const tbl = (teks, aksi) => { const b = elemen("button", teks, "polos lebar"); b.type = "button"; b.onclick = aksi; return b; };
const isian = (label, tag = "input") => { const e = elemen(tag); e.placeholder = label; e.setAttribute("aria-label", label); e.style.marginTop = "8px"; return e; };
const grup = (judul, ...isi) => { const d = elemen("details"); d.append(elemen("summary", judul), ...isi); wadah.append(d); return d; };
const tampilan = () => produk.filter((p) => p.nama && cocok(p));
const ubah = (pesan) => { berubah = true; tampil(); kabar(pesan + " Tekan Simpan untuk menerbitkan."); };
const csvProduk = (d) => [kolom.join(","), ...d.map((p) => kolom.map((k) => '"' + String(p[k] ?? "").replace(/"/g, '""') + '"').join(","))].join("\n") + "\n";

/* --- produk (filter mengikuti tab Produk) --- */
const lama = isian("Nama kategori lama"), baru = isian("Nama kategori baru");
const teksBanyak = isian("Satu produk per baris: Kategori;Nama;Harga", "textarea");
teksBanyak.rows = 4;
const urutkan = (f) => { produk.sort(f); ubah("Urutan diubah."); };
grup("📦 Alat produk (mengikuti filter di tab Produk)", lama, baru,
  tbl("Ganti nama kategori", () => {
    const a = lama.value.trim(), b = baru.value.trim(), kena = produk.filter((p) => p.kategori === a);
    if (!b || !kena.length) return kabar("❌ Kategori lama tidak ditemukan atau nama baru kosong.");
    kena.forEach((p) => (p.kategori = b));
    ubah(`${kena.length} produk dipindahkan.`);
  }),
  tbl("Bulatkan harga ke atas (Rp500)", () => {
    if (!confirm(`Bulatkan harga ${tampilan().length} produk?`)) return;
    tampilan().forEach((p) => (p.harga = String(Math.ceil(angka(p.harga) / 500) * 500)));
    ubah("Harga dibulatkan.");
  }),
  tbl("Hapus semua yang tampil", () => {
    const kena = new Set(tampilan());
    if (!kena.size || !confirm(`Hapus ${kena.size} produk? Unduh CSV dulu kalau ragu.`)) return;
    produk = produk.filter((p) => !kena.has(p));
    ubah("Produk dihapus.");
  }),
  tbl("Tandai yang tampil: laris", () => { tampilan().forEach((p) => (p.status = "laris")); ubah("Ditandai laris."); }),
  tbl("Unduh CSV yang tampil", () => unduh("produk-pilihan.csv", csvProduk(tampilan()))),
  tbl("Urutkan nama A-Z", () => urutkan((a, b) => String(a.nama).localeCompare(String(b.nama), "id", { numeric: true }))),
  tbl("Urutkan harga termurah", () => urutkan((a, b) => angka(a.harga) - angka(b.harga))),
  teksBanyak,
  tbl("Tambah banyak produk", () => {
    const d = teksBanyak.value.split("\n").map((b) => b.split(";").map((x) => x.trim())).filter((x) => x[1] && angka(x[2]));
    if (!d.length) return kabar("❌ Format: Kategori;Nama;Harga");
    d.forEach(([kategori, nama, harga]) => produk.push({ kategori, nama, harga: String(angka(harga)), tujuan: "Nomor HP", status: "ada" }));
    teksBanyak.value = "";
    ubah(`${d.length} produk ditambahkan. Cek kolom data yang diminta.`);
  }));

/* --- versi --- */
const muat = (v, pesan) => {
  if (!v || !Array.isArray(v.produk)) return kabar("❌ Belum ada yang tersimpan.");
  if (!confirm("Ganti isian di admin dengan versi itu?")) return;
  isiForm(v.cfg, v.produk);
  berubah = true;
  kabar(pesan + " Tekan Simpan untuk menerbitkan.");
};
const isiSekarang = () => ({ cfg: kumpulkan(), produk });
grup("🗂 Draf dan versi",
  tbl("Simpan draf di HP ini", () => { try { kabar(simpanLokal("draf", isiSekarang()) ? "✅ Draf disimpan." : "❌ Gagal."); } catch (e) { kabar("❌ " + e.message); } }),
  tbl("Muat draf", () => muat(bacaLokal("draf"), "Draf dimuat.")),
  tbl("Kembalikan versi sebelum Simpan terakhir", () => muat(bacaLokal("sebelum"), "Versi lama dimuat.")));
const simpanAsli = $("simpan").onclick;
$("simpan").onclick = async () => {
  try {
    const r = await fetch("produk.csv", { cache: "no-store" });
    if (r.ok) simpanLokal("sebelum", { cfg: CONFIG, produk: bacaCSV(await r.text()) });
  } catch {}
  await simpanAsli();
};

/* --- analisis --- */
const hasil = elemen("pre", "", "baris");
const jumlah = (d, k) => d.reduce((t, x) => t + (x[k] || 0), 0);
const bulanIni = () => bacaJual().filter((x) => x.tanggal.slice(0, 7) === hariIni().slice(0, 7));
grup("📊 Analisis",
  tbl("Salin laporan bulan ini", () => {
    const d = bulanIni();
    salinKe(`Laporan bulan ${hariIni().slice(0, 7)}\nTransaksi: ${d.length}\nOmzet: ${rp(jumlah(d, "total"))}\nUntung: ${rp(jumlah(d, "untung"))}`, "✅ Laporan tersalin.");
  }),
  tbl("Hari paling ramai", () => {
    const n = {};
    bacaJual().forEach((x) => { const h = new Date(x.tanggal + "T12:00").toLocaleDateString("id-ID", { weekday: "long" }); n[h] = (n[h] || 0) + 1; });
    const u = Object.entries(n).sort((a, b) => b[1] - a[1]);
    hasil.textContent = u.length ? u.map(([h, j]) => `${h}: ${j} transaksi`).join("\n") : "Belum ada data.";
  }),
  tbl("Rata-rata dan margin bulan ini", () => {
    const d = bulanIni(), m = d.filter((x) => x.untung != null);
    hasil.textContent = d.length ? `Rata-rata per transaksi: ${rp(Math.round(jumlah(d, "total") / d.length))}\n` +
      (m.length ? `Margin: ${Math.round((jumlah(m, "untung") / jumlah(m, "total")) * 100)}%` : "Isi harga modal untuk melihat margin.") : "Belum ada data.";
  }), hasil);

/* --- pelanggan --- */
const pNama = isian("Nama pelanggan"), pNomor = isian("Nomor HP"), pCatat = isian("Catatan");
const daftarP = elemen("div");
const nomorWA = (n) => n.replace(/\D/g, "").replace(/^0/, "62");
function tampilP() {
  daftarP.replaceChildren(...bacaLokal("pelanggan", []).map((p, i) => {
    const d = elemen("div", "", "baris");
    const chat = elemen("button", "Chat", "polos"), hapus = elemen("button", "Hapus", "polos");
    chat.onclick = () => open(`https://wa.me/${nomorWA(p.nomor)}`, "_blank", "noopener");
    hapus.onclick = () => { const x = bacaLokal("pelanggan", []); x.splice(i, 1); simpanLokal("pelanggan", x); tampilP(); };
    d.append(elemen("span", `${p.nama} · ${p.nomor}${p.catat ? " · " + p.catat : ""}`), chat, hapus);
    return d;
  }));
}
const cNomor = isian("Nomor HP yang mau dichat");
const promo = elemen("pre", "", "baris");
grup("👥 Pelanggan", pNama, pNomor, pCatat,
  tbl("Simpan pelanggan", () => {
    if (!pNama.value.trim() || nomorWA(pNomor.value).length < 10) return kabar("❌ Isi nama dan nomor yang benar.");
    simpanLokal("pelanggan", [{ nama: pNama.value.trim(), nomor: pNomor.value.trim(), catat: pCatat.value.trim() }, ...bacaLokal("pelanggan", [])]);
    pNama.value = pNomor.value = pCatat.value = "";
    tampilP();
  }), daftarP, cNomor,
  tbl("Chat nomor ini", () => {
    const n = nomorWA(cNomor.value);
    if (n.length < 10) return kabar("❌ Nomor belum benar.");
    open(`https://wa.me/${n}`, "_blank", "noopener");
  }),
  tbl("Buat teks siaran promo", () => {
    const d = produk.filter((p) => p.status === "laris").slice(0, 5);
    promo.textContent = `Halo! ${$("namaToko").value} siap melayani.\n${d.map((p) => `• ${p.nama}: ${rp(angka(p.harga))}`).join("\n")}\nPesan di: ${new URL("./", location.href).href}`;
    salinKe(promo.textContent, "✅ Teks promo tersalin. Kirim hanya ke pelanggan yang mau menerima.");
  }), promo);
tampilP();

/* --- stok angka, catatan, privasi --- */
const sNama = isian("Produk", "select"), sJumlah = isian("Jumlah stok");
sJumlah.inputMode = "numeric";
const daftarS = elemen("div");
function tampilS() {
  const s = bacaLokal("stok", {});
  daftarS.replaceChildren(...Object.entries(s).map(([n, j]) => elemen("div", `${j <= 3 ? "⚠️ " : ""}${n}: ${j}`, "baris")));
}
const grupStok = grup("📉 Stok angka (hanya di HP ini)", sNama, sJumlah,
  tbl("Atur stok", () => {
    if (!sNama.value || sJumlah.value.trim() === "") return kabar("❌ Pilih produk dan isi jumlah.");
    const s = bacaLokal("stok", {});
    s[sNama.value] = angka(sJumlah.value);
    simpanLokal("stok", s);
    tampilS();
  }), elemen("small", "Berkurang otomatis saat dijual lewat Kasir.", "ket"), daftarS);
grupStok.addEventListener("toggle", () => {
  if (!grupStok.open) return;
  const pilihan = sNama.value;
  sNama.replaceChildren(...produk.filter((p) => p.nama).map((p) => new Option(p.nama, p.nama)));
  if (pilihan) sNama.value = pilihan;
  tampilS();
});
const geserStok = (barang, arah) => {
  const s = bacaLokal("stok", {});
  barang.forEach((n) => { if (n in s) s[n] = Math.max(0, s[n] + arah); });
  simpanLokal("stok", s);
  tampilS();
};
let barangTerakhir = [];
const jualAsli = jual;
jual = (bon) => {
  const barang = nota.map((x) => x.nama), sebelum = bacaJual().length;
  jualAsli(bon);
  if (bacaJual().length > sebelum) { barangTerakhir = barang; geserStok(barang, -1); }
};
const batalAsli = $("batalJual").onclick;
$("batalJual").onclick = () => {
  const sebelum = bacaJual().length;
  batalAsli();
  if (bacaJual().length < sebelum) geserStok(barangTerakhir, 1);
};

const catatan = isian("Catatan toko, misalnya: isi saldo besok", "textarea");
catatan.rows = 4;
catatan.value = bacaLokal("catatan", "");
catatan.oninput = () => simpanLokal("catatan", catatan.value);
grup("📝 Catatan toko", catatan);

const sembunyi = (on) => {
  ["uHari", "uBulan", "uUntung", "uKeluar", "uBon"].forEach((i) => ($(i).style.filter = on ? "blur(8px)" : ""));
  simpanLokal("sembunyi", on);
};
const tesHasil = elemen("p", "", "ket");
grup("⚙️ Lainnya",
  tbl("Sembunyikan / tampilkan angka omzet", () => sembunyi(!bacaLokal("sembunyi", false))),
  tbl("Tes token GitHub", async () => {
    if (!$("token").value.trim()) return (tesHasil.textContent = "Isi token di tab Akses dulu.");
    tesHasil.textContent = "Memeriksa...";
    try {
      const r = await fetch(`https://api.github.com/repos/${encodeURIComponent($("pemilik").value.trim())}/${encodeURIComponent($("repo").value.trim())}`,
        { headers: { Authorization: "Bearer " + $("token").value.trim() }, cache: "no-store" });
      tesHasil.textContent = r.ok ? "✅ Token bisa membuka repo. Izin menulis baru pasti setelah Simpan." : `❌ Ditolak (kode ${r.status}).`;
    } catch { tesHasil.textContent = "❌ Tidak ada koneksi."; }
  }), tesHasil,
  tbl("Cadangkan pelanggan, stok, catatan", () => unduh("cadangan-alat.json", JSON.stringify({ pelanggan: bacaLokal("pelanggan", []), stok: bacaLokal("stok", {}), catatan: bacaLokal("catatan", "") }))));
sembunyi(bacaLokal("sembunyi", false));

const flash = (jam) => () => {
  const d = new Date(Date.now() + jam * 3600000);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  $("flashSampai").value = d.toISOString().slice(0, 16);
  berubah = true;
  kabar(`Flash sale ${jam} jam disetel. Isi harga flash di produk, lalu Simpan.`);
};
grup("⚡ Flash sale cepat", tbl("1 jam", flash(1)), tbl("6 jam", flash(6)), tbl("24 jam", flash(24)),
  tbl("Matikan flash sale", () => { $("flashSampai").value = ""; berubah = true; kabar("Flash sale dimatikan. Tekan Simpan."); }));
})();
