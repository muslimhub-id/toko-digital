function bacaCSV(teks) {
  const baris = [];
  let sel = "", row = [], kutip = false;
  for (let i = 0; i < teks.length; i++) {
    const c = teks[i];
    if (kutip) {
      if (c === '"' && teks[i + 1] === '"') { sel += '"'; i++; }
      else if (c === '"') kutip = false;
      else sel += c;
    } else if (c === '"') kutip = true;
    else if (c === ",") { row.push(sel); sel = ""; }
    else if (c === "\n") { row.push(sel); baris.push(row); sel = ""; row = []; }
    else if (c !== "\r") sel += c;
  }
  if (sel || row.length) { row.push(sel); baris.push(row); }
  const kepala = (baris.shift() || []).map((h) => h.trim().toLowerCase());
  return baris
    .map((r) => Object.fromEntries(kepala.map((h, i) => [h, (r[i] || "").trim()])))
    .map((p) => ({ ...p, harga: Number(p.harga.replace(/\D/g, "")) }))
    .filter((p) => p.nama && p.harga);
}

