// Pembacaan CSV, pembersihan, sampling, dan bootstrap. Semua ditulis sendiri (tanpa library).

// Parser CSV sederhana: mendukung tanda kutip, "" (escape), CRLF, dan BOM.
function parseCSV(text) {
  if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
  const rows = [];
  let row = [], field = "", inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else inQ = false;
      } else field += c;
    } else if (c === '"') inQ = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.length > 1 || row[0] !== "") rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  return rows;
}

function normHeader(h) { return String(h).toLowerCase().replace(/[^a-z0-9]/g, ""); }

// Ubah baris CSV menjadi daftar karyawan {employeeId, title, supervisor}.
// Baris tanpa Employee ID dibuang; ID duplikat dibuang agar kunci unik.
function rowsToEmployees(rows) {
  if (rows.length < 2) throw new Error("CSV kosong.");
  const head = rows[0].map(normHeader);
  const col = (names) => {
    for (let i = 0; i < head.length; i++)
      for (let k = 0; k < names.length; k++) if (head[i] === names[k]) return i;
    return -1;
  };
  const cId = col(["employeeid", "empid", "id"]);
  const cTitle = col(["title", "jobtitle"]);
  const cSup = col(["supervisor"]);
  if (cId < 0) throw new Error("Kolom Employee ID (EmpID / Employee ID) tidak ditemukan di header CSV.");

  const seen = new Set();            // hanya untuk pra-pemrosesan (bukan bagian algoritma yang diukur)
  const out = [];
  let dropped = 0;
  for (let r = 1; r < rows.length; r++) {
    const raw = (rows[r][cId] || "").trim();
    if (raw === "") { dropped++; continue; }
    const id = /^\d+$/.test(raw) ? Number(raw) : raw;
    if (seen.has(id)) { dropped++; continue; }
    seen.add(id);
    out.push({
      employeeId: id,
      title: cTitle >= 0 ? (rows[r][cTitle] || "").trim() : "",
      supervisor: cSup >= 0 ? (rows[r][cSup] || "").trim() : "",
      synthetic: false,
    });
  }
  return { employees: out, dropped };
}

// PRNG berbenih agar sampling bisa diulang (reproducible).
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleCopy(arr, rng) {            // Fisher-Yates
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

// Ambil n karyawan (urutan acak). Jika data asli kurang dari n: bootstrap
// (duplikasi baris acak dengan Employee ID baru yang unik, ditandai synthetic).
function sampleEmployees(pool, n, rng) {
  const shuffled = shuffleCopy(pool, rng);
  if (shuffled.length >= n) return shuffled.slice(0, n);
  const out = shuffled.slice();
  let maxNum = 0;
  for (let i = 0; i < pool.length; i++)
    if (typeof pool[i].employeeId === "number" && pool[i].employeeId > maxNum) maxNum = pool[i].employeeId;
  let next = maxNum;
  while (out.length < n) {
    const base = pool[Math.floor(rng() * pool.length)];
    next++;
    out.push({ employeeId: next, title: base.title, supervisor: base.supervisor, synthetic: true });
  }
  return shuffleCopy(out, rng);
}

// Data demo SINTETIS (hanya untuk mencoba aplikasi). Untuk laporan, muat CSV asli dari Kaggle.
function makeDemoEmployees(n, rng) {
  const titles = ["Production Technician I", "Production Technician II", "Area Sales Manager",
    "Software Engineer", "IT Support", "Data Analyst", "Network Engineer", "Sr. Accountant"];
  const sups = ["Brandon Reed", "Dana Whitfield", "Marcus Lee", "Sofia Alvarez", "Kenji Tanaka", "Priya Nair"];
  const out = [];
  for (let i = 0; i < n; i++) {
    out.push({
      employeeId: 3427 + i,
      title: titles[Math.floor(rng() * titles.length)],
      supervisor: sups[Math.floor(rng() * sups.length)],
      synthetic: true,
    });
  }
  return out;
}
