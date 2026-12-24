const $ = (id) => document.getElementById(id);
const rupiah = (n) => "Rp" + n.toLocaleString("id-ID");
let produk = [], pilih = "Semua", halaman = "beranda", diskon = null;

function baca(kunci, awal) {
  try { return JSON.parse(localStorage.getItem(kunci)) ?? awal; } catch { return awal; }
}
function tulis(kunci, nilai) {
  try { localStorage.setItem(kunci, JSON.stringify(nilai)); } catch {}
}
let favorit = baca("favorit", []);
const OPERATOR = [["Telkomsel", /^08(1[123]|2[123]|5[123])/], ["Indosat", /^08(1[456]|5[5678])/],
  ["XL", /^08(1[789]|59|7[78])/], ["Axis", /^083[1238]/], ["Tri", /^089[5-9]/], ["Smartfren", /^088/]];
const perluHP = (p) => /nomor hp/i.test(p.tujuan || "");
const rapikanHP = (v) => v.replace(/[\s.-]/g, "").replace(/^(\+?62)/, "0");
const hpSah = (v) => /^08\d{8,11}$/.test(rapikanHP(v));
function ketHP(v) {
  if (!v.trim()) return "";
  if (!hpSah(v)) return "Nomor belum lengkap atau salah";
  const o = OPERATOR.find(([, pola]) => pola.test(rapikanHP(v)));
  return o ? "Operator (perkiraan): " + o[0] : "Operator tidak dikenali";
}
let waktuToast;
function toast(teks) {
  let t = $("toast");
  if (!t) { t = buat("div"); t.id = "toast"; t.setAttribute("role", "status"); document.body.append(t); }
  t.textContent = teks;
  t.hidden = false;
  clearTimeout(waktuToast);
  waktuToast = setTimeout(() => (t.hidden = true), 1500);
}
const lambang = (k) => /pulsa/i.test(k) ? "📱" : /data|kuota/i.test(k) ? "📶" : /game|voucher/i.test(k) ? "🎮" : "🛍️";
let keranjang = [];
try {
  const simpan = JSON.parse(localStorage.getItem("keranjang"));
  if (Array.isArray(simpan)) keranjang = simpan;
} catch {}

function simpanKeranjang() {
  try { localStorage.setItem("keranjang", JSON.stringify(keranjang)); } catch {}
}

function buat(tag, teks, kelas) {
  const e = document.createElement(tag);
  if (teks) e.textContent = teks;
  if (kelas) e.className = kelas;
  return e;
}

function tampil() {
  const daftar = ["Semua", ...new Set(produk.map((p) => p.kategori))];
  if (!daftar.includes(pilih)) pilih = "Semua";
  $("kategori").replaceChildren(...daftar.map((k) => {
    const b = buat("button", k === "Semua" ? k : `${lambang(k)} ${k}`, k === pilih ? "aktif" : "");
    b.onclick = () => { pilih = k; tampil(); };
    return b;
  }));
  const cari = $("cari").value.trim().toLowerCase();
  const hasil = produk
    .filter((p) => halaman !== "favorit" || favorit.includes(p.nama))
    .filter((p) => pilih === "Semua" || p.kategori === pilih)
    .filter((p) => `${p.nama} ${p.kategori}`.toLowerCase().includes(cari))
    .sort((a, b) => $("urut").value === "murah" ? a.harga - b.harga : $("urut").value === "mahal" ? b.harga - a.harga : 0);
  const laris = produk.filter((p) => (p.status || "").toLowerCase() === "laris");
  $("laris").hidden = !laris.length || halaman !== "beranda" || pilih !== "Semua" || !!cari;
  $("rakLaris").replaceChildren(...laris.map(kartuProduk));
  $("jumlah").textContent = `${hasil.length} produk`;
  $("produk").replaceChildren(...(hasil.length ? hasil.map(kartuProduk)
    : [buat("p", halaman === "favorit" ? "Belum ada favorit. Ketuk ☆ di produk." : "Produk tidak ditemukan.", "kosong")]));
}

function kartuProduk(p) {
  const kartu = buat("div", "", "kartu");
  const status = (p.status || "").toLowerCase();
  const asli = Number((p.hargaasli || "").replace(/\D/g, ""));
  kartu.append(gambarProduk(p));
  kartu.onclick = (e) => { if (!e.target.closest("button")) bukaDetail(p); };
  if (asli > p.harga) kartu.append(buat("span", `Hemat ${Math.max(1, Math.round((1 - p.harga / asli) * 100))}%`, "label"));
  else if (status === "laris") kartu.append(buat("span", "Laris", "label"));
  if (p.flash) kartu.append(buat("span", "⚡ Flash sale", "label"));
  const judul = buat("button", p.nama, "nama judul");
  judul.onclick = () => bukaDetail(p);
  kartu.append(judul);
  if (p.keterangan) kartu.append(buat("small", p.keterangan, "ket"));
  if (asli > p.harga) kartu.append(buat("div", rupiah(asli), "coret"));
  kartu.append(buat("div", rupiah(p.harga), "harga"));
  const suka = favorit.includes(p.nama);
  const f = buat("button", suka ? "★" : "☆", "bintang");
  f.setAttribute("aria-label", (suka ? "Hapus dari favorit: " : "Jadikan favorit: ") + p.nama);
  f.onclick = () => {
    favorit = suka ? favorit.filter((n) => n !== p.nama) : [...favorit, p.nama];
    tulis("favorit", favorit);
    tampil();
  };
  const habis = status === "habis";
  const b = buat("button", habis ? "Habis" : "+ Tambah");
  b.disabled = habis;
  b.onclick = () => tambahKeranjang(p);
  kartu.append(f, b);
  return kartu;
}

const subtotal = () => keranjang.reduce((t, p) => t + p.harga, 0);
const potongan = () => diskon ? Math.round(subtotal() * diskon.persen / 100) : 0;
const total = () => subtotal() - potongan();

function hitung() {
  simpanKeranjang();
  $("buka").hidden = keranjang.length === 0;
  $("buka").textContent = `Lihat pesanan (${keranjang.length}) - ${rupiah(total())}`;
  $("total").textContent = (diskon ? `Diskon ${diskon.kode}: -${rupiah(potongan())} · ` : "") + "Total: " + rupiah(total());
}

function isiKeranjang() {
  $("samakan").hidden = keranjang.filter(perluHP).length < 2;
  const nomor = baca("riwayat", []).flatMap((r) => r.barang || []).map((b) => b.isian).filter(hpSah);
  $("nomorLama").replaceChildren(...[...new Set(nomor)].slice(0, 5).map((n) => new Option(n, n)));
  $("isi").replaceChildren(...keranjang.map((p, i) => {
    const d = buat("div", "", "baris");
    const hapus = buat("button", "Hapus", "polos");
    hapus.onclick = () => {
      keranjang.splice(i, 1); hitung(); isiKeranjang();
      if (!keranjang.length) $("keranjang").close();
    };
    const input = buat("input");
    if (perluHP(p)) input.setAttribute("list", "nomorLama");
    input.placeholder = p.tujuan || "Keterangan";
    input.value = p.isian;
    const ket = buat("small", perluHP(p) ? ketHP(p.isian) : "");
    if (perluHP(p)) input.inputMode = "tel";
    input.oninput = () => {
      p.isian = input.value;
      if (perluHP(p)) ket.textContent = ketHP(p.isian);
      simpanKeranjang();
    };
    d.append(buat("span", `${p.nama} - ${rupiah(p.harga)}`), hapus, input, ket);
    return d;
  }));
}

$("cari").oninput = tampil;
$("bayar").replaceChildren(...CONFIG.pembayaran.map((m) => buat("option", m.nama)));
function infoBayar() {
  const m = CONFIG.pembayaran[$("bayar").selectedIndex];
  $("infoBayar").textContent = m.info;
  $("qris").hidden = !m.gambar;
  if (m.gambar) $("qris").src = m.gambar;
}
$("bayar").onchange = infoBayar;
infoBayar();

$("buka").onclick = () => { isiKeranjang(); $("keranjang").showModal(); };
$("tutup").onclick = () => $("keranjang").close();
$("kirim").onclick = () => {
  if (keranjang.some((p) => !p.isian.trim())) return alert("Isi data tujuan untuk semua produk dulu.");
  const salah = keranjang.find((p) => perluHP(p) && !hpSah(p.isian));
  if (salah) return alert("Cek lagi nomor HP untuk " + salah.nama);
  const kode = "TD" + Date.now().toString(36).slice(-6).toUpperCase();
  const lama = baca("riwayat", []);
  lama.unshift({ kode, barang: keranjang.map((p) => ({ nama: p.nama, isian: p.isian })), waktu: new Date().toLocaleString("id-ID"), item: keranjang.map((p) => p.nama).join(", "), total: total() });
  tulis("riwayat", lama.slice(0, 10));
  const rincian = keranjang.map((p, i) =>
    `${i + 1}. ${p.nama} - ${rupiah(p.harga)}\n   ${p.tujuan || "Keterangan"}: ${p.isian.trim()}`);
  const pesan = `Halo ${CONFIG.namaToko}, saya mau pesan:\nKode: ${kode}\n\n${rincian.join("\n")}\n${diskon ? `\nPromo ${diskon.kode}: -${rupiah(potongan())}` : ""}\nTotal: ${rupiah(total())}\nBayar via: ${$("bayar").value}${$("catatan").value.trim() ? `\nCatatan: ${$("catatan").value.trim()}` : ""}`;
  keranjang = [];
  diskon = null;
  $("kupon").value = $("catatan").value = "";
  hitung();
  $("keranjang").close();
  location.href = `https://wa.me/${CONFIG.nomorWA}?text=${encodeURIComponent(pesan)}`;
};

document.title = $("nama").textContent = CONFIG.namaToko;
$("slogan").textContent = CONFIG.slogan;
document.documentElement.style.setProperty("--warna", CONFIG.warna);

fetch(CONFIG.sheetCSV || "produk.csv", { cache: "no-store" })
  .then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); })
  .then((t) => { produk = bacaCSV(t);
    if (sisaFlash() > 0) produk = produk.map((p) => {
      const f = Number((p.hargaflash || "").replace(/\D/g, ""));
      return f && f < p.harga ? { ...p, harga: f, hargaasli: String(p.harga), flash: true } : p;
    });
    keranjang = keranjang.flatMap((k) => {
      const p = produk.find((x) => x.nama === k.nama && x.status.toLowerCase() !== "habis");
      return p ? [{ ...p, isian: k.isian || "" }] : [];
    });
    hitung(); tampil();
  })
  .catch(() => ($("produk").textContent = "Produk gagal dimuat. Coba muat ulang."));

const gelapAwal = matchMedia("(prefers-color-scheme: dark)").matches;
let tema = baca("tema", gelapAwal ? "gelap" : "terang");
document.documentElement.dataset.tema = tema;
$("tema").onclick = () => {
  tema = tema === "gelap" ? "terang" : "gelap";
  document.documentElement.dataset.tema = tema;
  tulis("tema", tema);
};
const daftarPromo = String(CONFIG.promo || "").split("|").map((t) => t.trim()).filter(Boolean);
if (daftarPromo.length) {
  let ke = 0;
  const geser = () => ($("promo").textContent = "🔥 " + daftarPromo[ke++ % daftarPromo.length]);
  geser();
  $("promo").hidden = false;
  if (daftarPromo.length > 1) setInterval(geser, 4000);
}
if (CONFIG.jamBuka && CONFIG.jamTutup) {
  // jam mengikuti jam di HP pengunjung
  const kini = new Date().toTimeString().slice(0, 5);
  const { jamBuka: a, jamTutup: z } = CONFIG;
  const buka = a <= z ? kini >= a && kini < z : kini >= a || kini < z;
  $("status").textContent = (buka ? "🟢 Buka" : "🔴 Tutup, pesanan dibalas saat buka") + ` (${a} - ${z})`;
  $("status").hidden = false;
}
$("salin").onclick = async () => {
  try {
    await navigator.clipboard.writeText($("infoBayar").textContent);
    $("salin").textContent = "Tersalin";
  } catch { $("salin").textContent = "Gagal, salin manual"; }
  setTimeout(() => ($("salin").textContent = "Salin info bayar"), 1500);
};
function tampilRiwayat() {
  const lama = baca("riwayat", []);
  if (!lama.length) return $("isiLama").replaceChildren(buat("p", "Belum ada pesanan.", "kosong"));
  const kartu = lama.map((r) => {
    const d = buat("div", "", "kotak");
    d.append(buat("pre", `${r.kode ? r.kode + " · " : ""}${r.waktu}\n${r.item}\n${rupiah(r.total)}`));
    if (r.barang) {
      const lagi = buat("button", "Pesan lagi");
      lagi.onclick = () => pesanLagi(r.barang);
      d.append(lagi);
    }
    return d;
  });
  const hapus = buat("button", "Hapus riwayat", "polos");
  hapus.onclick = () => { if (confirm("Hapus semua riwayat?")) { tulis("riwayat", []); tampilRiwayat(); } };
  $("isiLama").replaceChildren(...kartu, hapus);
}

function bukaHalaman(h) {
  halaman = h;
  $("beranda").hidden = h === "riwayat" || h === "bantuan";
  $("riwayat").hidden = h !== "riwayat";
  $("bantuan").hidden = h !== "bantuan";
  document.querySelectorAll(".menu button").forEach((b) => b.classList.toggle("aktif", b.dataset.hal === h));
  if (h === "riwayat") tampilRiwayat();
  else tampil();
  scrollTo(0, 0);
}
document.querySelectorAll(".menu button").forEach((b) => (b.onclick = () => bukaHalaman(b.dataset.hal)));
document.querySelector('.menu button').classList.add("aktif");

const daftarKupon = CONFIG.kupon || [];
$("boksKupon").hidden = !daftarKupon.length;
$("pakai").onclick = () => {
  const kode = $("kupon").value.trim().toUpperCase();
  const k = daftarKupon.find((x) => x.kode.toUpperCase() === kode && x.persen > 0 && x.persen <= 90);
  diskon = k ? { kode, persen: Number(k.persen) } : null;
  hitung();
  toast(k ? `Diskon ${k.persen}% dipakai` : "Kode tidak berlaku");
};

function pesanLagi(barang) {
  let lewat = 0;
  if (keranjang.length && !confirm("Ganti isi keranjang dengan pesanan ini?")) return;
  keranjang = [];
  barang.forEach((b) => {
    const p = produk.find((x) => x.nama === b.nama && x.status.toLowerCase() !== "habis");
    if (p) keranjang.push({ ...p, isian: b.isian });
    else lewat++;
  });
  hitung();
  bukaHalaman("beranda");
  if (lewat) alert(lewat + " produk sudah habis atau tidak ada lagi.");
  if (keranjang.length) { isiKeranjang(); $("keranjang").showModal(); }
}
$("urut").onchange = tampil;
$("chat").onclick = () => {
  location.href = `https://wa.me/${CONFIG.nomorWA}?text=${encodeURIComponent(`Halo ${CONFIG.namaToko}, saya mau tanya.`)}`;
};
$("bagikan").onclick = async () => {
  try {
    if (navigator.share) await navigator.share({ title: CONFIG.namaToko, url: location.href });
    else { await navigator.clipboard.writeText(location.href); $("bagikan").textContent = "Link tersalin"; }
  } catch {}
};


if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
let tawaran;
addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  tawaran = e;
  $("pasang").hidden = false;
});
$("pasang").onclick = async () => {
  if (!tawaran) return;
  tawaran.prompt();
  await tawaran.userChoice;
  tawaran = null;
  $("pasang").hidden = true;
};
addEventListener("offline", () => toast("Offline: harga mungkin belum terbaru"));

function sisaFlash() {
  const akhir = Date.parse(CONFIG.flashSampai || "");
  return akhir ? akhir - Date.now() : 0;
}
if (sisaFlash() > 0) {
  const jalan = () => {
    const s = Math.floor(sisaFlash() / 1000);
    if (s <= 0) return location.reload();
    const dua = (n) => String(n).padStart(2, "0");
    const hari = Math.floor(s / 86400);
    $("flash").textContent = `⚡ Flash sale berakhir ${hari ? hari + " hari " : ""}${dua(Math.floor(s / 3600) % 24)}:${dua(Math.floor(s / 60) % 60)}:${dua(s % 60)}`;
  };
  $("flash").hidden = false;
  jalan();
  setInterval(jalan, 1000);
}
$("samakan").onclick = () => {
  const hp = keranjang.filter(perluHP);
  if (!hp.length || !hpSah(hp[0].isian)) return toast("Isi nomor pertama dengan benar dulu");
  hp.forEach((p) => (p.isian = hp[0].isian));
  simpanKeranjang();
  isiKeranjang();
};

function gambarProduk(p) {
  const kotak = buat("div", lambang(p.kategori), "lambang");
  if (p.gambar) {
    const img = buat("img");
    img.alt = "";
    img.onload = () => kotak.replaceChildren(img);
    img.src = p.gambar; // kalau gagal dimuat, ikon tetap tampil
  }
  return kotak;
}
function tambahKeranjang(p) {
  keranjang.push({ ...p, isian: "" });
  hitung();
  toast(p.nama + " ditambahkan");
}
function bukaDetail(p) {
  const habis = (p.status || "").toLowerCase() === "habis";
  $("isiDetail").replaceChildren(gambarProduk(p), buat("h2", p.nama), buat("p", p.kategori, "ket"),
    buat("p", rupiah(p.harga), "harga"), buat("p", p.keterangan || "Belum ada keterangan."),
    buat("p", "Data yang perlu diisi: " + (p.tujuan || "Keterangan"), "ket"));
  $("tambahDetail").textContent = habis ? "Habis" : "+ Tambah ke pesanan";
  $("tambahDetail").disabled = habis;
  $("tambahDetail").onclick = () => { $("detail").close(); tambahKeranjang(p); };
  $("detail").showModal();
}
$("tutupDetail").onclick = () => $("detail").close();
