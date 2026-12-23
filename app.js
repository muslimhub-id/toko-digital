const $ = (id) => document.getElementById(id);
const rupiah = (n) => "Rp" + n.toLocaleString("id-ID");
let produk = [], pilih = "Semua";

function baca(kunci, awal) {
  try { return JSON.parse(localStorage.getItem(kunci)) ?? awal; } catch { return awal; }
}
function tulis(kunci, nilai) {
  try { localStorage.setItem(kunci, JSON.stringify(nilai)); } catch {}
}
let favorit = baca("favorit", []);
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
  const daftar = ["Semua", "Favorit", ...new Set(produk.map((p) => p.kategori))];
  $("kategori").replaceChildren(...daftar.map((k) => {
    const b = buat("button", k, k === pilih ? "aktif" : "");
    b.onclick = () => { pilih = k; tampil(); };
    return b;
  }));
  $("produk").replaceChildren(...produk
    .filter((p) => pilih === "Semua" || (pilih === "Favorit" ? favorit.includes(p.nama) : p.kategori === pilih))
    .filter((p) => p.nama.toLowerCase().includes($("cari").value.trim().toLowerCase()))
    .sort((a, b) => $("urut").value === "murah" ? a.harga - b.harga : $("urut").value === "mahal" ? b.harga - a.harga : 0)
    .map((p) => {
      const kartu = buat("div", "", "kartu");
      kartu.append(buat("div", lambang(p.kategori), "lambang"), buat("div", p.nama, "nama"), buat("div", rupiah(p.harga), "harga"));
      const habis = p.status.toLowerCase() === "habis";
      const b = buat("button", habis ? "Habis" : "Tambah");
      b.disabled = habis;
      b.onclick = () => { keranjang.push({ ...p, isian: "" }); hitung(); };
      const suka = favorit.includes(p.nama);
      const f = buat("button", suka ? "★" : "☆", "bintang");
      f.setAttribute("aria-label", (suka ? "Hapus dari favorit: " : "Jadikan favorit: ") + p.nama);
      f.onclick = () => {
        favorit = suka ? favorit.filter((n) => n !== p.nama) : [...favorit, p.nama];
        tulis("favorit", favorit);
        tampil();
      };
      if (p.status.toLowerCase() === "laris") kartu.append(buat("span", "Laris", "label"));
      kartu.append(f, b);
      return kartu;
    }));
}

const total = () => keranjang.reduce((t, p) => t + p.harga, 0);

function hitung() {
  simpanKeranjang();
  $("buka").hidden = keranjang.length === 0;
  $("buka").textContent = `Lihat pesanan (${keranjang.length}) - ${rupiah(total())}`;
  $("total").textContent = "Total: " + rupiah(total());
}

function isiKeranjang() {
  $("isi").replaceChildren(...keranjang.map((p, i) => {
    const d = buat("div", "", "baris");
    const hapus = buat("button", "Hapus", "polos");
    hapus.onclick = () => {
      keranjang.splice(i, 1); hitung(); isiKeranjang();
      if (!keranjang.length) $("keranjang").close();
    };
    const input = buat("input");
    input.placeholder = p.tujuan || "Keterangan";
    input.value = p.isian;
    input.oninput = () => { p.isian = input.value; simpanKeranjang(); };
    d.append(buat("span", `${p.nama} - ${rupiah(p.harga)}`), hapus, input);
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
  const lama = baca("riwayat", []);
  lama.unshift({ waktu: new Date().toLocaleString("id-ID"), item: keranjang.map((p) => p.nama).join(", "), total: total() });
  tulis("riwayat", lama.slice(0, 10));
  const rincian = keranjang.map((p, i) =>
    `${i + 1}. ${p.nama} - ${rupiah(p.harga)}\n   ${p.tujuan || "Keterangan"}: ${p.isian.trim()}`);
  const pesan = `Halo ${CONFIG.namaToko}, saya mau pesan:\n\n${rincian.join("\n")}\n\nTotal: ${rupiah(total())}\nBayar via: ${$("bayar").value}`;
  location.href = `https://wa.me/${CONFIG.nomorWA}?text=${encodeURIComponent(pesan)}`;
};

document.title = $("nama").textContent = CONFIG.namaToko;
$("slogan").textContent = CONFIG.slogan;
document.documentElement.style.setProperty("--warna", CONFIG.warna);

fetch(CONFIG.sheetCSV || "produk.csv", { cache: "no-store" })
  .then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); })
  .then((t) => { produk = bacaCSV(t);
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
if (CONFIG.promo) { $("promo").textContent = "🔥 " + CONFIG.promo; $("promo").hidden = false; }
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
$("riwayat").onclick = () => {
  const lama = baca("riwayat", []);
  $("isiLama").replaceChildren(...(lama.length
    ? lama.map((r) => {
        const d = buat("div", "", "baris");
        d.append(buat("pre", `${r.waktu}\n${r.item}\n${rupiah(r.total)}`));
        return d;
      })
    : [buat("p", "Belum ada pesanan.")]));
  $("lama").showModal();
};
$("tutupLama").onclick = () => $("lama").close();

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
