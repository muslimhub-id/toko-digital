const $ = (id) => document.getElementById(id);
const rupiah = (n) => "Rp" + n.toLocaleString("id-ID");
const angka = (v) => Number(String(v || "").replace(/\D/g, ""));

// Tiap folder toko punya simpanan sendiri
const FOLDER = location.pathname.replace(/[^/]*$/, "");
function baca(kunci, awal) {
  try { return JSON.parse(localStorage.getItem(kunci + ":" + FOLDER)) ?? awal; } catch { return awal; }
}
function tulis(kunci, nilai) {
  try { localStorage.setItem(kunci + ":" + FOLDER, JSON.stringify(nilai)); } catch {}
}
const daftarAman = (k) => { const v = baca(k, []); return Array.isArray(v) ? v : []; };

let produk = [], pilih = "Semua", halaman = "beranda", diskon = null, sudahDimuat = false;
let terhapus = null, pilihMerek = "", batas = 20, saringanLama = "";
// Merek dikenali dari nama produk; tanda pendek dipakai sebagai ikon (bukan logo)
const MEREK = [["Telkomsel", /\btelkomsel\b/i, "TS", "#dc2626"], ["Indosat", /\b(indosat|im3)\b/i, "IM3", "#ca8a04"],
  ["XL", /\bxl\b/i, "XL", "#1d4ed8"], ["Axis", /\baxis\b/i, "AX", "#7e22ce"], ["Tri", /\btri\b/i, "3", "#0f172a"],
  ["Smartfren", /\bsmartfren\b/i, "SF", "#db2777"], ["Mobile Legends", /mobile legends/i, "ML", "#1e3a8a"],
  ["Free Fire", /free fire/i, "FF", "#c2410c"], ["PUBG", /pubg/i, "PUBG", "#854d0e"], ["Roblox", /roblox/i, "RBX", "#374151"],
  ["Genshin", /genshin/i, "GI", "#0e7490"], ["Valorant", /valorant/i, "VAL", "#be123c"]];
const merekDari = (p) => MEREK.find(([, pola]) => pola.test(p.nama));
function nomorDicari() {
  const n = $("cari").value.replace(/[\s.-]/g, "").replace(/^\+?62/, "0");
  return /^08\d{2,11}$/.test(n) ? n : "";
}
const operatorDari = (n) => (OPERATOR.find(([, pola]) => pola.test(n)) || [])[0];
const bedaOperator = (p, v) => {
  const m = perluHP(p) && merekDari(p), o = hpSah(v) && operatorDari(rapikanHP(v));
  return !!(m && o && m[0] !== o);
};
let keranjang = daftarAman("keranjang"), favorit = daftarAman("favorit");

function buat(tag, teks, kelas) {
  const e = document.createElement(tag);
  if (teks) e.textContent = teks;
  if (kelas) e.className = kelas;
  return e;
}
function tombol(teks, aksi, kelas) {
  const b = buat("button", teks, kelas);
  b.type = "button";
  b.onclick = aksi;
  return b;
}
let waktuToast;
function toast(teks) {
  let t = $("toast");
  if (!t) { t = buat("div"); t.id = "toast"; t.setAttribute("role", "status"); }
  (document.querySelector("dialog[open]") || document.body).append(t);
  t.textContent = teks;
  t.hidden = false;
  clearTimeout(waktuToast);
  waktuToast = setTimeout(() => (t.hidden = true), 1800);
}
async function salinTeks(teks, pesan) {
  try { await navigator.clipboard.writeText(teks); toast(pesan); } catch { toast("Gagal menyalin"); }
}
async function bagi(judul, url) {
  if (navigator.share) { try { await navigator.share({ title: judul, url }); } catch {} }
  else salinTeks(url, "Link tersalin");
}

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
const lambang = (k) => /pulsa/i.test(k) ? "📱" : /data|kuota/i.test(k) ? "📶" : /game|voucher/i.test(k) ? "🎮" : "🛍️";
const statusP = (p) => (p.status || "").toLowerCase();
const habis = (p) => statusP(p) === "habis";

function sisaFlash() {
  const akhir = Date.parse(CONFIG.flashSampai || "");
  return akhir ? akhir - Date.now() : 0;
}
function olahProduk(daftar) {
  if (sisaFlash() <= 0) return daftar;
  return daftar.map((p) => {
    const f = angka(p.hargaflash);
    return f && f < p.harga ? { ...p, harga: f, hargaasli: String(p.harga), flash: true } : p;
  });
}
const diskonan = (p) => angka(p.hargaasli) > p.harga;

/* ---------- daftar produk ---------- */
function gambarProduk(p) {
  const m = merekDari(p);
  const kotak = buat("div", m ? m[2] : lambang(p.kategori), "lambang");
  if (m) { kotak.classList.add("tanda"); kotak.style.background = m[3]; }
  if (p.gambar && !baca("hemat", false)) {
    const img = buat("img");
    img.alt = "";
    img.onload = () => { kotak.style.background = ""; kotak.replaceChildren(img); };
    img.src = p.gambar;
  }
  return kotak;
}
function kartuProduk(p) {
  const kartu = buat("div", "", "kartu");
  kartu.onclick = (e) => { if (!e.target.closest("button")) bukaDetail(p); };
  kartu.append(gambarProduk(p));
  if (p.flash) kartu.append(buat("span", "⚡ Flash sale", "label"));
  else if (diskonan(p)) kartu.append(buat("span", `Hemat ${Math.max(1, Math.round((1 - p.harga / angka(p.hargaasli)) * 100))}%`, "label"));
  else if (statusP(p) === "laris") kartu.append(buat("span", "Laris", "label"));
  kartu.append(tombol(p.nama, () => bukaDetail(p), "nama judul"));
  if (p.keterangan) kartu.append(buat("small", p.keterangan, "ket"));
  if (diskonan(p)) kartu.append(buat("div", rupiah(angka(p.hargaasli)), "coret"));
  kartu.append(buat("div", rupiah(p.harga), "harga"));
  const suka = favorit.includes(p.nama);
  const bintang = tombol(suka ? "★" : "☆", () => {
    favorit = suka ? favorit.filter((n) => n !== p.nama) : [...favorit, p.nama];
    tulis("favorit", favorit);
    tampil();
  }, "bintang");
  bintang.setAttribute("aria-label", (suka ? "Hapus dari favorit: " : "Jadikan favorit: ") + p.nama);
  const tambah = tombol(habis(p) ? "Habis" : "+ Tambah", () => tambahKeranjang(p), "aksi");
  tambah.disabled = habis(p);
  kartu.append(bintang, tambah);
  return kartu;
}

function tampil() {
  if (!sudahDimuat) return;
  const kategori = ["Semua", ...(produk.some(diskonan) ? ["Diskon"] : []), ...new Set(produk.map((p) => p.kategori).filter(Boolean))];
  if (!kategori.includes(pilih)) pilih = "Semua";
  $("kategori").replaceChildren(...kategori.map((k) =>
    tombol(k === "Semua" ? k : k === "Diskon" ? "🏷️ Diskon" : `${lambang(k)} ${k}`, () => { pilih = k; tampil(); }, k === pilih ? "aktif" : "")));
  const nomor = nomorDicari();
  const operator = nomor && operatorDari(nomor);
  const cari = nomor ? "" : $("cari").value.trim().toLowerCase();
  const merek = MEREK.filter((m) => produk.some((p) => merekDari(p) === m && (pilih === "Semua" || p.kategori === pilih)));
  if (!merek.some((m) => m[0] === pilihMerek)) pilihMerek = "";
  $("merek").hidden = pilih === "Semua" || pilih === "Diskon" || merek.length < 2;
  if ($("merek").hidden) pilihMerek = "";
  $("merek").replaceChildren(...["", ...merek.map((m) => m[0])].map((n) =>
    tombol(n || "Semua merek", () => { pilihMerek = n; tampil(); }, n === pilihMerek ? "aktif" : "")));
  $("infoNomor").hidden = !nomor;
  $("infoNomor").textContent = operator ? `Menampilkan produk ${operator} (perkiraan dari awalan nomor)` : "Operator belum dikenali";
  const urut = $("urut").value;
  const hasil = produk
    .filter((p) => halaman !== "favorit" || favorit.includes(p.nama))
    .filter((p) => pilih === "Semua" || (pilih === "Diskon" ? diskonan(p) : p.kategori === pilih))
    .filter((p) => !$("tersedia").checked || !habis(p))
    .filter((p) => { if (!$("rentang").value) return true; const [a, z] = $("rentang").value.split("-").map(Number); return p.harga >= a && p.harga <= z; })
    .filter((p) => !pilihMerek || merekDari(p)?.[0] === pilihMerek)
    .filter((p) => !nomor || (perluHP(p) && merekDari(p)?.[0] === operator))
    .filter((p) => `${p.nama} ${p.kategori} ${p.keterangan || ""}`.toLowerCase().includes(cari))
    .sort((a, b) => urut === "murah" ? a.harga - b.harga : urut === "mahal" ? b.harga - a.harga : urut === "az" ? a.nama.localeCompare(b.nama, "id") : 0);
  const utama = halaman === "beranda" && pilih === "Semua" && !cari && !nomor;
  const laris = produk.filter((p) => statusP(p) === "laris");
  $("laris").hidden = !utama || !laris.length;
  $("rakLaris").replaceChildren(...laris.map(kartuProduk));
  const kali = {};
  daftarAman("riwayat").flatMap((r) => r.barang || []).forEach((x) => (kali[x.nama] = (kali[x.nama] || 0) + 1));
  const sering = produk.filter((p) => kali[p.nama] >= 2 && !habis(p)).sort((a, b) => kali[b.nama] - kali[a.nama]).slice(0, 5);
  $("sering").hidden = !utama || !sering.length;
  $("rakSering").replaceChildren(...sering.map((p) => tombol(`+ ${p.nama}`, () => tambahKeranjang(p))));
  const dilihat = daftarAman("dilihat").map((n) => produk.find((p) => p.nama === n)).filter(Boolean);
  $("dilihat").hidden = !utama || !dilihat.length;
  $("rakDilihat").replaceChildren(...dilihat.map((p) => tombol(`${lambang(p.kategori)} ${p.nama}`, () => bukaDetail(p))));
  const saringan = [halaman, pilih, pilihMerek, $("cari").value, urut, $("tersedia").checked, $("rentang").value].join("|");
  if (saringan !== saringanLama) { batas = 20; saringanLama = saringan; }
  $("jumlah").textContent = `${hasil.length} produk`;
  const daftar = baca("bentuk", "kisi") === "daftar";
  $("produk").classList.toggle("daftar", daftar);
  $("bentuk").textContent = daftar ? "▦" : "☰";
  $("produk").replaceChildren(...(hasil.length ? hasil.slice(0, batas).map(kartuProduk)
    : [buat("p", halaman === "favorit" ? "Belum ada favorit. Ketuk ☆ di produk." : "Produk tidak ditemukan.", "kosong")]));
  if (hasil.length > batas) $("produk").append(tombol(`Tampilkan lagi (${hasil.length - batas})`, () => { batas += 20; tampil(); }, "polos lagi"));
}

function bukaDetail(p) {
  tulis("dilihat", [p.nama, ...daftarAman("dilihat").filter((n) => n !== p.nama)].slice(0, 6));
  $("isiDetail").replaceChildren(gambarProduk(p), buat("h2", p.nama), buat("p", p.kategori, "ket"),
    buat("p", rupiah(p.harga), "harga"), buat("p", p.keterangan || "Belum ada keterangan."),
    buat("p", "Data yang perlu diisi: " + (p.tujuan || "Keterangan"), "ket"));
  const serupa = produk.filter((x) => x.nama !== p.nama && x.kategori === p.kategori && merekDari(x) === merekDari(p) && !habis(x)).slice(0, 4);
  if (serupa.length) {
    const rak = buat("div", "", "chip");
    rak.append(...serupa.map((x) => tombol(`${x.nama} · ${rupiah(x.harga)}`, () => bukaDetail(x))));
    $("isiDetail").append(buat("p", "Produk serupa", "ket"), rak);
  }
  $("tanyaProduk").onclick = () => chatWA(`Halo ${CONFIG.namaToko}, saya mau tanya soal ${p.nama} (${rupiah(p.harga)}).`);
  $("tambahDetail").textContent = habis(p) ? "Habis" : "+ Tambah ke pesanan";
  $("tambahDetail").disabled = habis(p);
  $("tambahDetail").onclick = () => { $("detail").close(); tambahKeranjang(p); };
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set("p", p.nama);
  $("bagiProduk").onclick = () => bagi(p.nama + " - " + CONFIG.namaToko, url.href);
  if (!$("detail").open) $("detail").showModal();
}
$("tutupDetail").onclick = () => $("detail").close();
$("detail").onclose = tampil;

/* ---------- keranjang ---------- */
const subtotal = () => keranjang.reduce((t, p) => t + p.harga, 0);
const potongan = () => (diskon ? Math.round((subtotal() * diskon.persen) / 100) : 0);
const total = () => subtotal() - potongan();

function hitung() {
  tulis("keranjang", keranjang);
  $("buka").hidden = !keranjang.length;
  $("buka").textContent = `Lihat pesanan (${keranjang.length}) - ${rupiah(total())}`;
  $("lencana").hidden = !keranjang.length;
  $("lencana").textContent = keranjang.length;
  $("total").textContent = (diskon ? `Diskon ${diskon.kode}: -${rupiah(potongan())} · ` : "") + "Total: " + rupiah(total());
}
function tambahKeranjang(p) {
  const nomor = nomorDicari();
  keranjang.push({ ...p, isian: perluHP(p) && hpSah(nomor) ? nomor : "" });
  hitung();
  toast(p.nama + " ditambahkan");
}
function isiKeranjang() {
  $("samakan").hidden = keranjang.filter(perluHP).length < 2;
  const lama = daftarAman("riwayat").flatMap((r) => r.barang || []).map((b) => b.isian).filter(hpSah);
  $("nomorLama").replaceChildren(...[...new Set(lama)].slice(0, 5).map((n) => new Option(n, n)));
  const kontak = daftarAman("kontak");
  $("isi").replaceChildren(...(keranjang.length ? keranjang.map((p, i) => {
    const d = buat("div", "", "baris");
    const input = buat("input");
    const isiKet = () => ketHP(p.isian) + (bedaOperator(p, p.isian) ? " ⚠️ Tidak cocok dengan produk ini" : "");
    const ket = buat("small", perluHP(p) ? isiKet() : "", "ket");
    input.placeholder = p.tujuan || "Keterangan";
    input.value = p.isian;
    if (perluHP(p)) { input.inputMode = "tel"; input.setAttribute("list", "nomorLama"); }
    input.oninput = () => {
      p.isian = input.value;
      if (perluHP(p)) ket.textContent = isiKet();
      tulis("keranjang", keranjang);
    };
    d.append(buat("span", `${p.nama} - ${rupiah(p.harga)}`),
      tombol("+1", () => { keranjang.splice(i + 1, 0, { ...p, isian: "" }); hitung(); isiKeranjang(); }, "polos"),
      tombol("Hapus", () => { terhapus = { i, p }; keranjang.splice(i, 1); hitung(); isiKeranjang(); }, "polos"), input);
    if (kontak.length) {
      const s = buat("select");
      s.setAttribute("aria-label", "Pilih dari buku nomor");
      s.append(new Option("Pilih dari buku nomor", ""), ...kontak.map((k) => new Option(`${k.nama} (${k.isi})`, k.isi)));
      s.onchange = () => { if (s.value) { input.value = s.value; input.oninput(); } };
      d.append(s);
    }
    d.append(ket);
    return d;
  }) : [buat("p", "Belum ada produk di pesanan.", "kosong")]));
  if (terhapus) $("isi").append(tombol(`↩ Urungkan hapus ${terhapus.p.nama}`, () => {
    keranjang.splice(terhapus.i, 0, terhapus.p);
    terhapus = null;
    hitung();
    isiKeranjang();
  }, "polos"));
  $("kirim").disabled = !keranjang.length;
}
function bukaKeranjang() {
  isiKeranjang();
  hitung();
  if (!$("keranjang").open) $("keranjang").showModal();
}
$("buka").onclick = bukaKeranjang;
$("tutup").onclick = () => $("keranjang").close();
$("kosongkan").onclick = () => {
  if (keranjang.length && confirm("Kosongkan semua pesanan?")) { keranjang = []; hitung(); isiKeranjang(); }
};
$("samakan").onclick = () => {
  const hp = keranjang.filter(perluHP);
  if (!hp.length || !hpSah(hp[0].isian)) return toast("Isi nomor pertama dengan benar dulu");
  hp.forEach((p) => (p.isian = hp[0].isian));
  tulis("keranjang", keranjang);
  isiKeranjang();
};

const metode = CONFIG.pembayaran || [];
$("bayar").replaceChildren(...metode.map((m) => buat("option", m.nama)));
function infoBayar() {
  const m = metode[$("bayar").selectedIndex] || {};
  $("infoBayar").textContent = m.info || "";
  $("salin").hidden = !m.info;
  $("qris").hidden = !m.gambar;
  if (m.gambar) $("qris").src = m.gambar;
}
$("bayar").onchange = infoBayar;
infoBayar();
$("salin").onclick = () => salinTeks($("infoBayar").textContent, "Info bayar tersalin");

const daftarKupon = CONFIG.kupon || [];
$("boksKupon").hidden = !daftarKupon.length;
$("pakai").onclick = () => {
  const kode = $("kupon").value.trim().toUpperCase();
  const k = daftarKupon.find((x) => x.kode.toUpperCase() === kode && x.persen > 0 && x.persen <= 90);
  diskon = k ? { kode, persen: Number(k.persen) } : null;
  hitung();
  toast(k ? `Diskon ${k.persen}% dipakai` : "Kode tidak berlaku");
};

$("kirim").onclick = () => {
  if (!keranjang.length) return;
  if (keranjang.some((p) => !p.isian.trim())) return alert("Isi data tujuan untuk semua produk dulu.");
  const salah = keranjang.find((p) => perluHP(p) && !hpSah(p.isian));
  if (salah) return alert("Cek lagi nomor HP untuk " + salah.nama);
  const beda = keranjang.find((p) => bedaOperator(p, p.isian));
  if (beda && !confirm(`Nomor ${beda.isian} sepertinya bukan ${merekDari(beda)[0]}. Tetap pesan ${beda.nama}?`)) return;
  const kode = "TD" + Date.now().toString(36).slice(-6).toUpperCase();
  const rincian = keranjang.map((p, i) => `${i + 1}. ${p.nama} - ${rupiah(p.harga)}\n   ${p.tujuan || "Keterangan"}: ${p.isian.trim()}`);
  const catatan = $("catatan").value.trim();
  const pesan = `Halo ${CONFIG.namaToko}, saya mau pesan:\nKode: ${kode}\n\n${rincian.join("\n")}\n` +
    (diskon ? `\nPromo ${diskon.kode}: -${rupiah(potongan())}` : "") +
    `\nTotal: ${rupiah(total())}\nBayar via: ${$("bayar").value}` + (catatan ? `\nCatatan: ${catatan}` : "");
  const riwayat = daftarAman("riwayat");
  riwayat.unshift({ kode, barang: keranjang.map((p) => ({ nama: p.nama, isian: p.isian })),
    waktu: new Date().toLocaleString("id-ID"), item: keranjang.map((p) => p.nama).join(", "), total: total() });
  tulis("riwayat", riwayat.slice(0, 10));
  keranjang = [];
  terhapus = null;
  diskon = null;
  $("kupon").value = $("catatan").value = "";
  hitung();
  $("keranjang").close();
  location.href = `https://wa.me/${CONFIG.nomorWA}?text=${encodeURIComponent(pesan)}`;
};

/* ---------- riwayat ---------- */
function pesanLagi(barang) {
  if (keranjang.length && !confirm("Ganti isi pesanan dengan yang ini?")) return;
  let lewat = 0;
  keranjang = [];
  barang.forEach((b) => {
    const p = produk.find((x) => x.nama === b.nama && !habis(x));
    if (p) keranjang.push({ ...p, isian: b.isian });
    else lewat++;
  });
  hitung();
  if (lewat) alert(lewat + " produk sudah habis atau tidak ada lagi.");
  if (keranjang.length) bukaKeranjang();
}
function tampilRiwayat() {
  const lama = daftarAman("riwayat");
  if (!lama.length) return $("isiLama").replaceChildren(buat("p", "Belum ada pesanan.", "kosong"));
  const kartu = lama.map((r) => {
    const d = buat("div", "", "kotak");
    d.append(buat("pre", `${r.kode ? r.kode + " · " : ""}${r.waktu}\n${r.item}\n${rupiah(r.total)}`));
    if (r.barang) d.append(tombol("Pesan lagi", () => pesanLagi(r.barang)));
    if (r.kode) d.append(tombol("Tanya status", () => chatWA(`Halo ${CONFIG.namaToko}, bagaimana status pesanan ${r.kode}?`), "polos"));
    d.append(tombol("Hapus", () => {
      tulis("riwayat", daftarAman("riwayat").filter((x) => !(x.kode === r.kode && x.waktu === r.waktu)));
      tampilRiwayat();
    }, "polos"));
    return d;
  });
  $("isiLama").replaceChildren(...kartu, tombol("Hapus riwayat", () => {
    if (confirm("Hapus semua riwayat?")) { tulis("riwayat", []); tampilRiwayat(); }
  }, "polos"));
}

/* ---------- akun: buku nomor dan tampilan ---------- */
function tampilKontak() {
  const kontak = daftarAman("kontak");
  $("daftarKontak").replaceChildren(...kontak.map((k, i) => {
    const d = buat("div", "", "baris");
    d.append(buat("span", `${k.nama} · ${k.isi}`), tombol("Hapus", () => {
      kontak.splice(i, 1);
      tulis("kontak", kontak);
      tampilKontak();
    }, "polos"));
    return d;
  }));
}
$("simpanKontak").onclick = () => {
  const nama = $("kontakNama").value.trim(), isi = $("kontakIsi").value.trim();
  if (!nama || !isi) return toast("Isi nama dan nomor");
  tulis("kontak", [{ nama, isi }, ...daftarAman("kontak")].slice(0, 20));
  $("kontakNama").value = $("kontakIsi").value = "";
  tampilKontak();
  toast("Nomor disimpan");
};
const WARNA = [CONFIG.warna || "#0f766e", "#1d4ed8", "#7c3aed", "#be185d", "#b45309"];
function pakaiWarna() {
  const w = WARNA[baca("aksen", 0)] || WARNA[0];
  document.documentElement.style.setProperty("--warna", w);
  $("aksen").replaceChildren(...WARNA.map((x, i) => {
    const b = tombol("", () => { tulis("aksen", i); pakaiWarna(); }, x === w ? "aktif" : "");
    b.style.background = x;
    b.setAttribute("aria-label", "Warna " + (i + 1));
    return b;
  }));
}
function pakaiBesar() {
  $("besar").checked = !!baca("besar", false);
  document.documentElement.toggleAttribute("data-besar", $("besar").checked);
}
$("besar").onchange = () => { tulis("besar", $("besar").checked); pakaiBesar(); };

let tema = baca("tema", matchMedia("(prefers-color-scheme: dark)").matches ? "gelap" : "terang");
document.documentElement.dataset.tema = tema;
$("tema").onclick = () => {
  tema = tema === "gelap" ? "terang" : "gelap";
  document.documentElement.dataset.tema = tema;
  tulis("tema", tema);
};

/* ---------- navigasi dan pencarian ---------- */
function bukaHalaman(h) {
  if (h === "keranjang") return bukaKeranjang();
  halaman = h;
  $("beranda").hidden = h === "riwayat" || h === "akun";
  $("riwayat").hidden = h !== "riwayat";
  $("akun").hidden = h !== "akun";
  document.querySelectorAll(".menu button").forEach((b) => b.classList.toggle("aktif", b.dataset.hal === h));
  if (h === "riwayat") tampilRiwayat();
  else if (h === "akun") tampilKontak();
  else tampil();
  scrollTo(0, 0);
}
document.querySelectorAll(".menu button").forEach((b) => (b.onclick = () => bukaHalaman(b.dataset.hal)));
document.querySelector(".menu button").classList.add("aktif");

function tampilCariLama() {
  const lama = daftarAman("cariLama");
  $("cariLama").hidden = !lama.length;
  $("cariLama").replaceChildren(...lama.map((t) => tombol("🔎 " + t, () => { $("cari").value = t; tampil(); })),
    tombol("✕ Hapus", () => { tulis("cariLama", []); tampilCariLama(); }));
}
$("cari").oninput = tampil;
$("cari").onchange = () => {
  const t = $("cari").value.trim();
  if (t.length < 2 || nomorDicari()) return;
  tulis("cariLama", [t, ...daftarAman("cariLama").filter((x) => x !== t)].slice(0, 4));
  setTimeout(tampilCariLama, 300); // ditunda supaya tombol yang sedang diketuk tidak bergeser
};
$("urut").onchange = $("tersedia").onchange = tampil;
$("bentuk").onclick = () => { tulis("bentuk", baca("bentuk", "kisi") === "kisi" ? "daftar" : "kisi"); tampil(); };
addEventListener("scroll", () => ($("keatas").hidden = scrollY < 500), { passive: true });
$("keatas").onclick = () => scrollTo({ top: 0, behavior: "smooth" });

/* ---------- info toko ---------- */
document.title = $("nama").textContent = CONFIG.namaToko;
if (CONFIG.logo) {
  const logo = buat("img", "", "logo");
  logo.alt = "";
  logo.onload = () => $("nama").before(logo);
  logo.src = CONFIG.logo;
}
$("slogan").textContent = CONFIG.slogan;
const daftarPromo = String(CONFIG.promo || "").split("|").map((t) => t.trim()).filter(Boolean);
if (daftarPromo.length) {
  let ke = 0;
  const geser = () => ($("promo").textContent = "🔥 " + daftarPromo[ke++ % daftarPromo.length]);
  geser();
  $("promo").hidden = false;
  if (daftarPromo.length > 1) setInterval(geser, 4000);
}
if (CONFIG.jamBuka && CONFIG.jamTutup) {
  const kini = new Date().toTimeString().slice(0, 5);
  const { jamBuka: a, jamTutup: z } = CONFIG;
  const buka = a <= z ? kini >= a && kini < z : kini >= a || kini < z;
  $("status").textContent = (buka ? "🟢 Buka" : "🔴 Tutup, pesanan dibalas saat buka") + ` (${a} - ${z})`;
  $("status").hidden = false;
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
function chatWA(teks) {
  location.href = `https://wa.me/${CONFIG.nomorWA}?text=${encodeURIComponent(teks)}`;
}
$("chat").onclick = () => chatWA(`Halo ${CONFIG.namaToko}, saya mau tanya.`);
$("salinRingkas").onclick = () => {
  if (!keranjang.length) return toast("Pesanan masih kosong");
  salinTeks(keranjang.map((p) => `${p.nama} - ${rupiah(p.harga)}${p.isian ? " (" + p.isian + ")" : ""}`).join("\n") + `\nTotal: ${rupiah(total())}`, "Ringkasan tersalin");
};
const jam = new Date().getHours();
$("sapaan").textContent = `Selamat ${jam < 11 ? "pagi" : jam < 15 ? "siang" : jam < 19 ? "sore" : "malam"} 👋`;
$("panduan").hidden = baca("panduan", false);
$("mengerti").onclick = () => { tulis("panduan", true); $("panduan").hidden = true; };
$("hemat").checked = !!baca("hemat", false);
$("hemat").onchange = () => { tulis("hemat", $("hemat").checked); tampil(); };
$("rentang").onchange = tampil;
$("bagikan").onclick = () => bagi(CONFIG.namaToko, location.origin + location.pathname);

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
let tawaran;
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); tawaran = e; $("pasang").hidden = false; });
$("pasang").onclick = async () => {
  if (!tawaran) return;
  tawaran.prompt();
  await tawaran.userChoice;
  tawaran = null;
  $("pasang").hidden = true;
};
addEventListener("offline", () => toast("Offline: harga mungkin belum terbaru"));

pakaiWarna();
pakaiBesar();
tampilCariLama();
hitung();

fetch(CONFIG.sheetCSV || "produk.csv", { cache: "no-store" })
  .then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); })
  .then((t) => {
    produk = olahProduk(bacaCSV(t));
    sudahDimuat = true;
    keranjang = keranjang.flatMap((k) => {
      const p = produk.find((x) => x.nama === k.nama && !habis(x));
      return p ? [{ ...p, isian: k.isian || "" }] : [];
    });
    hitung();
    tampil();
    const minta = new URLSearchParams(location.search).get("p");
    const p = minta && produk.find((x) => x.nama === minta);
    if (p) bukaDetail(p);
  })
  .catch(() => ($("produk").replaceChildren(buat("p", "Produk gagal dimuat. Coba muat ulang.", "kosong"))));
