// Antarmuka: memuat data, mencari (Strategy Pattern), benchmark, grafik, dan ekspor Markdown.
const $ = (id) => document.getElementById(id);
const state = { pool: [], poolLabel: "", data: [], sorted: [], search: new EmployeeSearch(new LinearSearch()), results: null };
const strategies = { linear: new LinearSearch(), binary: new BinarySearch() };
const COMPLEXITY = { linear: "O(n)", binary: "O(log n)" };

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function setStatus(el, msg, cls) { el.textContent = msg; el.className = "status " + (cls || ""); }
const fms = (v) => v.toFixed(7);
const fc = (v) => (Number.isInteger(v) ? String(v) : v.toFixed(2));
const isDemo = () => state.poolLabel.startsWith("Data demo");

// ---------- 1. Data ----------
(function initSizes() {
  $("selN").innerHTML = BENCH_SIZES.map((n) => `<option value="${n}"${n === 1000 ? " selected" : ""}>${n} data</option>`).join("");
})();

function setChips() {
  const c = $("chipData"), cn = $("chipN");
  if (!state.pool.length) { c.textContent = "Data belum dimuat"; c.className = "chip"; cn.hidden = true; return; }
  c.textContent = (isDemo() ? "Data demo" : "CSV asli") + " · " + state.pool.length + " ID unik";
  c.className = "chip " + (isDemo() || state.pool.length < 1000 ? "warn" : "ok");
  cn.hidden = false; cn.textContent = "n = " + state.data.length;
}

function setPool(pool, label, note) {
  state.pool = pool; state.poolLabel = label;
  $("btnLoad").disabled = pool.length === 0;
  setStatus($("dataStatus"), `${label}: ${pool.length} karyawan dengan ID unik. ${note || ""}`, pool.length >= 1000 && !isDemo() ? "ok" : "warn");
  loadSample();
}

function loadSample() {
  if (!state.pool.length) return;
  const n = Number($("selN").value);
  const rng = mulberry32(Number($("inpSeed").value) + n);
  state.data = sampleEmployees(state.pool, n, rng);
  state.sorted = mergeSortById(state.data);                 // pengurutan buatan sendiri
  const boot = state.data.some((e) => e.synthetic) && !isDemo();
  renderPreview(boot);
  document.body.classList.add("ready");
  $("btnSearch").disabled = false; $("inpId").disabled = false;
  $("btnBench").disabled = false;
  setStatus($("benchStatus"), "Siap. Klik Jalankan benchmark untuk mengukur semua ukuran n.", "");
  $("searchOut").innerHTML = "";
  renderQuickIds();
  setChips();
}

function renderPreview(boot) {
  const rows = state.data.slice(0, 8).map((e) =>
    `<tr><td class="num">${esc(e.employeeId)}</td><td class="t">${esc(e.title)}</td><td class="t">${esc(e.supervisor)}</td></tr>`).join("");
  $("preview").innerHTML =
    `<div><strong>Sampel aktif: ${state.data.length} karyawan</strong><span class="note"> (8 baris pertama, urutan acak)</span></div>` +
    `<div class="tablewrap"><table><thead><tr><th>Employee ID</th><th class="t">Title</th><th class="t">Supervisor</th></tr></thead><tbody>${rows}</tbody></table></div>` +
    (boot ? `<p class="note">Data asli kurang dari n, sebagian baris hasil bootstrap dengan ID baru.</p>` : "");
}

function renderQuickIds() {
  const n = state.data.length;
  if (!n) { $("quickWrap").hidden = true; return; }
  const items = [
    ["Awal data", state.data[0].employeeId, "Elemen pertama data acak: best case Linear Search"],
    ["Tengah (terurut)", state.sorted[Math.floor((n - 1) / 2)].employeeId, "Elemen tengah data terurut: best case Binary Search"],
    ["Akhir data", state.data[n - 1].employeeId, "Elemen terakhir data acak: worst case Linear Search"],
    ["Tidak ada", absentId(state.data), "ID yang pasti tidak ada: worst case kedua algoritma"],
  ];
  $("quickIds").innerHTML = items.map((it, i) =>
    `<button type="button" class="qchip" data-i="${i}" title="${esc(it[2])}">${it[0]}<b>${esc(it[1])}</b></button>`).join("");
  $("quickIds").querySelectorAll(".qchip").forEach((b) => b.addEventListener("click", () => {
    $("inpId").value = String(items[Number(b.dataset.i)][1]);
    doSearch();
  }));
  $("quickWrap").hidden = false;
}

function handleFile(f) {
  if (!f) return;
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const { employees, dropped } = rowsToEmployees(parseCSV(String(rd.result)));
      if (!employees.length) throw new Error("Tidak ada baris dengan Employee ID.");
      const note = (dropped ? `${dropped} baris dibuang (ID kosong/duplikat). ` : "") +
        (employees.length < 1000 ? "Kurang dari 1000 baris unik: ukuran besar memakai bootstrap." : "");
      $("drop").classList.add("has-file"); $("dropText").textContent = f.name;
      setPool(employees, "CSV asli (" + f.name + ")", note);
    } catch (e) { setStatus($("dataStatus"), "Gagal membaca CSV: " + e.message, "bad"); }
  };
  rd.readAsText(f);
}

$("csvFile").addEventListener("change", (ev) => handleFile(ev.target.files[0]));
["dragenter", "dragover"].forEach((t) => $("drop").addEventListener(t, (e) => { e.preventDefault(); $("drop").classList.add("over"); }));
["dragleave", "drop"].forEach((t) => $("drop").addEventListener(t, (e) => { e.preventDefault(); $("drop").classList.remove("over"); }));
$("drop").addEventListener("drop", (e) => handleFile(e.dataTransfer.files[0]));

$("btnDemo").addEventListener("click", () => {
  $("drop").classList.remove("has-file"); $("dropText").textContent = "Pilih file CSV atau seret ke sini";
  setPool(makeDemoEmployees(1000, mulberry32(7)), "Data demo (sintetis)", "Bukan dataset asli.");
});
$("btnLoad").addEventListener("click", loadSample);
$("selN").addEventListener("change", loadSample);

// ---------- 2. Pencarian ----------
function setAlgo(v) {
  $("selAlgo").value = v;
  document.querySelectorAll(".seg-btn").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.algo === v)));
}
document.querySelectorAll(".seg-btn").forEach((b) => b.addEventListener("click", () => {
  setAlgo(b.dataset.algo);
  if (state.data.length && $("inpId").value.trim() !== "") doSearch();   // langsung bandingkan hasil
}));
$("btnSearch").addEventListener("click", doSearch);
$("inpId").addEventListener("keydown", (e) => { if (e.key === "Enter") doSearch(); });

function fmtNs(ms) {
  const ns = ms * 1e6;
  return ns >= 1000 ? (ns / 1000).toFixed(3) + " µs" : ns.toFixed(1) + " ns";
}

function stepsTable(head, rows) {
  return `<div class="tablewrap"><table><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>` +
    rows.map((r) => `<tr>${r.map((c) => `<td class="num">${c}</td>`).join("")}</tr>`).join("") + `</tbody></table></div>`;
}

function explainLinear(strategy, data, target, res) {
  const n = data.length, tr = strategy.trace(data, target);
  const found = res.index >= 0;
  const rows = [];
  const show = tr.length <= 8 ? tr : tr.slice(0, 4).concat([null], tr.slice(-3));
  show.forEach((st) => {
    if (!st) rows.push(["…", "…", "(langkah di antaranya sama: ID tidak cocok)"]);
    else rows.push([st.i + 1, `data[${st.i}] = ${esc(st.id)}`, st.same ? "sama dengan target, selesai" : "tidak sama, lanjut"]);
  });
  const jml = found
    ? `ditemukan di indeks ${res.index}, jadi perbandingan = indeks + 1 = ${res.index} + 1 = <b>${res.comparisons}</b>`
    : `tidak ada, semua elemen diperiksa, jadi perbandingan = n = <b>${n}</b>`;
  return `<h4>A. Cara menghitung jumlah perbandingan</h4>
    <p>Linear Search memeriksa elemen satu per satu dari indeks 0. Setiap elemen yang diperiksa menambah penghitung <code>comparisons++</code>, berhenti saat ID sama dengan target.</p>
    ${stepsTable(["Perbandingan ke-", "Elemen diperiksa", "Hasil"], rows)}
    <p>Hasil: ${jml}.</p>
    <p>Rumus teori: best = 1, average = (n + 1) / 2 = ${((n + 1) / 2).toFixed(1)}, worst = n = ${n}. Kelas kompleksitas: <b>O(n)</b>.</p>`;
}

function explainBinary(strategy, data, target, res) {
  const n = data.length, tr = strategy.trace(data, target);
  const rows = tr.map((st, k) => [k + 1, st.low, st.high, `⌊(${st.low}+${st.high})/2⌋ = ${st.mid}`, esc(st.id), st.act]);
  const maxC = Math.floor(Math.log2(n)) + 1;
  return `<h4>A. Cara menghitung jumlah perbandingan</h4>
    <p>Binary Search (rekursif) memeriksa elemen tengah <code>mid = low + ⌊(high − low) / 2⌋</code>. Jika ID tengah lebih kecil dari target, ruang cari dipersempit ke kanan; jika lebih besar, ke kiri. Setiap pemanggilan rekursif = 1 perbandingan (<code>comparisons++</code>), sehingga jumlah perbandingan = banyak pemanggilan.</p>
    ${stepsTable(["Panggilan ke-", "low", "high", "mid", "data[mid]", "Keputusan"], rows)}
    <p>Hasil: ${tr.length} pemanggilan, jadi perbandingan = <b>${res.comparisons}</b>.</p>
    <p>Rumus teori: ruang cari dibagi dua tiap langkah, jadi worst = ⌊log₂ n⌋ + 1 = ⌊log₂ ${n}⌋ + 1 = ${Math.floor(Math.log2(n))} + 1 = <b>${maxC}</b>. Hasil ${res.comparisons} ≤ ${maxC}, ${res.comparisons <= maxC ? "sesuai teori" : "melebihi teori (periksa data terurut)"}. Kelas kompleksitas: <b>O(log n)</b>.</p>`;
}

function doSearch() {
  const raw = $("inpId").value.trim();
  if (raw === "") { $("searchOut").innerHTML = `<div class="res miss"><div class="res-head"><span class="badge">Perhatian</span>Masukkan Employee ID terlebih dahulu.</div></div>`; return; }
  const target = /^\d+$/.test(raw) ? Number(raw) : raw;
  const key = $("selAlgo").value;
  const strategy = strategies[key];
  state.search.setStrategy(strategy);                       // ganti algoritma tanpa ubah kode pemanggil
  const data = strategy.requiresSorted ? state.sorted : state.data;

  const res = state.search.find(data, target);               // hasil pencarian + jumlah perbandingan
  const m = measureDetailed(strategy, data, [target], 1000, 5, 5);   // waktu hanya di sekitar algoritma, diulang R kali

  const found = res.index >= 0;
  const e = found ? data[res.index] : null;
  const explain = strategy.requiresSorted ? explainBinary(strategy, data, target, res) : explainLinear(strategy, data, target, res);

  $("searchOut").innerHTML = `<div class="res${found ? "" : " miss"}">
      <div class="res-head"><span class="badge">${found ? "DITEMUKAN" : "TIDAK DITEMUKAN"}</span>
        <span>Employee ID ${esc(raw)}</span>
        <span class="res-sub">${found ? "pada indeks " + res.index + " (" + (strategy.requiresSorted ? "data terurut" : "data acak") + ")" : "setelah memeriksa data sampai habis"}</span></div>
      <div class="metrics">
        <div class="metric"><span class="m-label">Perbandingan</span><span class="m-val">${res.comparisons}</span><span class="m-sub">dari n = ${data.length} data</span></div>
        <div class="metric"><span class="m-label">Waktu per pencarian</span><span class="m-val">${fmtNs(m.perMs)}</span><span class="m-sub">${m.perMs.toFixed(7)} ms</span></div>
        <div class="metric"><span class="m-label">Algoritma</span><span class="m-val sm">${esc(strategy.name)}</span><span class="m-sub">kompleksitas ${COMPLEXITY[key]}</span></div>
      </div>
      ${found ? `<div class="emp"><div><span>Employee ID</span><b>${esc(e.employeeId)}</b></div><div><span>Title</span><b>${esc(e.title)}</b></div><div><span>Supervisor</span><b>${esc(e.supervisor)}</b></div></div>` : ""}
    </div>
    <details class="how" open><summary>Rumus dan cara perhitungan</summary><div class="how-body">
      ${explain}
      <h4>B. Cara menghitung waktu</h4>
      <p>Satu kali pencarian hanya butuh puluhan hingga ratusan nanodetik, lebih kecil dari ketelitian <code>performance.now()</code> di browser (sering dibulatkan ke 0,1 ms atau 0,005 ms), sehingga satu kali ukur akan terbaca 0. Karena itu pencarian yang sama diulang sebanyak <b>R</b> kali di dalam satu pengukuran, lalu totalnya dibagi R:</p>
      <p class="formula">t = (T<sub>akhir</sub> − T<sub>awal</sub>) / R</p>
      <ul>
        <li>R (otomatis disesuaikan agar total ≥ 5 ms) = <b>${m.R.toLocaleString("id-ID")}</b> pengulangan</li>
        <li>Total waktu R pencarian = <b>${m.totalMs.toFixed(4)} ms</b> (median dari ${m.repeats} kali pengukuran)</li>
        <li>t = ${m.totalMs.toFixed(4)} / ${m.R.toLocaleString("id-ID")} = <b>${m.perMs.toFixed(7)} ms</b> = ${fmtNs(m.perMs)}</li>
      </ul>
      <p class="note">Timer hanya membungkus pemanggilan algoritma. Render tabel, pembuatan penjelasan ini, dan pembacaan data tidak ikut dihitung. Angka bisa sedikit berbeda tiap klik karena kondisi CPU dan JIT; median dipakai untuk meredam hal itu.</p>
    </div></details>`;
}

// ---------- 3. Benchmark ----------
$("btnBench").addEventListener("click", async () => {
  if (!state.pool.length) return;
  const R = Math.max(100, Number($("inpR").value) | 0), rep = Math.max(1, Number($("inpRep").value) | 0);
  const seed = Number($("inpSeed").value) | 0;
  $("btnBench").disabled = true; $("prog").hidden = false; $("prog").value = 0;
  setStatus($("benchStatus"), "Benchmark berjalan...", "");
  try {
    const results = await runBenchmark(state.pool, { R, repeats: rep, seed }, (done, total, n) => {
      $("prog").value = done / total;
      setStatus($("benchStatus"), `Mengukur... selesai n = ${n} (${done}/${total})`, "");
    });
    state.results = results;
    const boot = results.some((r) => r.bootstrapped) && !isDemo();
    setStatus($("benchStatus"), `Selesai. Sumber: ${state.poolLabel}, median dari ${rep} pengukuran.` +
      (boot ? " Catatan: ukuran besar memakai bootstrap." : "") +
      (isDemo() ? " Ini data demo, bukan dataset asli." : ""), isDemo() ? "warn" : "ok");
    renderResults(results);
  } catch (e) {
    setStatus($("benchStatus"), "Benchmark gagal: " + e.message, "bad");
  }
  $("prog").hidden = true; $("btnBench").disabled = false;
});

// Tab hasil: Tabel / Grafik / Markdown (grafik digambar saat tab terlihat agar lebarnya benar).
function showTab(name) {
  document.querySelectorAll(".tab").forEach((t) => t.setAttribute("aria-selected", String(t.dataset.tab === name)));
  $("paneTables").hidden = name !== "tables";
  $("paneCharts").hidden = name !== "charts";
  $("paneMd").hidden = name !== "md";
  if (name === "charts" && state.results) drawCharts(state.results);
}
document.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => showTab(t.dataset.tab)));
let resizeTimer = null;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => { if (!$("paneCharts").hidden && state.results) drawCharts(state.results); }, 200);
});

function table(title, head, rows) {
  return `<h3>${title}</h3><div class="tablewrap"><table><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>` +
    rows.map((r) => `<tr>${r.map((c) => `<td class="num">${c}</td>`).join("")}</tr>`).join("") + `</tbody></table></div>`;
}

function ratioRows(results) {
  const out = [];
  for (let i = 0; i < results.length; i++) {
    const a = results[i];
    const b = results.find((r) => r.n === a.n * 2);          // pasangan n dan 2n (mis. 400 -> 800)
    if (!b) continue;
    out.push({ from: a.n, to: b.n, lin: b.linear.avg / a.linear.avg, bin: b.binary.avg / a.binary.avg,
               linC: b.linear.cAvg / a.linear.cAvg, binC: b.binary.cAvg / a.binary.cAvg });
  }
  return out;
}

function kpi(label, linV, linS, binV, binS) {
  return `<div class="kpi"><div class="k-l">${label}</div><div class="k-v">` +
    `<div class="lin"><b>${linV}</b><span>${linS}</span></div>` +
    (binV === "" ? "" : `<div class="bin"><b>${binV}</b><span>${binS}</span></div>`) + `</div></div>`;
}

function renderResults(rs) {
  const head = ["n", "Best (ms)", "Average (ms)", "Worst (ms)", "Perb. Best", "Perb. Avg", "Perb. Worst"];
  const rowsOf = (k) => rs.map((r) => [r.n, fms(r[k].best), fms(r[k].avg), fms(r[k].worst), fc(r[k].cBest), fc(r[k].cAvg), fc(r[k].cWorst)]);
  const ratios = ratioRows(rs);
  const last = rs[rs.length - 1];
  $("kpis").innerHTML =
    kpi(`Perbandingan rata-rata, n = ${last.n}`, fc(last.linear.cAvg), "Linear (≈ n/2)", fc(last.binary.cAvg), "Binary (≈ log₂ n)") +
    kpi(`Waktu rata-rata, n = ${last.n}`, fmtNs(last.linear.avg), "Linear", fmtNs(last.binary.avg), "Binary") +
    kpi(`Biaya sorting awal, n = ${last.n}`, fmtNs(last.sortMs), "Merge Sort, dilakukan sekali untuk Binary", "", "");
  $("benchOut").innerHTML =
    table("Linear Search (iteratif)", head, rowsOf("linear")) +
    table("Binary Search (rekursif)", head, rowsOf("binary")) +
    table("Biaya pengurutan awal (Merge Sort, untuk Binary Search)", ["n", "Waktu sorting (ms)"], rs.map((r) => [r.n, fms(r.sortMs)])) +
    table("Rasio pertumbuhan saat n dilipatduakan (average case)", ["Perubahan n", "Rasio waktu Linear", "Rasio waktu Binary", "Rasio perb. Linear", "Rasio perb. Binary"],
      ratios.map((q) => [`${q.from} → ${q.to}`, q.lin.toFixed(2), q.bin.toFixed(2), q.linC.toFixed(2), q.binC.toFixed(2)]));
  $("mdOut").value = toMarkdown(rs, ratios);
  $("benchResult").hidden = false;
  showTab("tables");
}

function drawCharts(rs) {
  const xs = rs.map((r) => r.n);
  const defs = [
    { id: "grafik-linear", title: "Linear Search: waktu vs n", yLabel: "ms per pencarian", series: [
      { name: "Best", color: "#1d7a4a", values: rs.map((r) => r.linear.best) },
      { name: "Average", color: "#1f5fbf", values: rs.map((r) => r.linear.avg) },
      { name: "Worst", color: "#b3261e", values: rs.map((r) => r.linear.worst) }] },
    { id: "grafik-binary", title: "Binary Search: waktu vs n", yLabel: "ms per pencarian", series: [
      { name: "Best", color: "#1d7a4a", values: rs.map((r) => r.binary.best) },
      { name: "Average", color: "#1f5fbf", values: rs.map((r) => r.binary.avg) },
      { name: "Worst", color: "#b3261e", values: rs.map((r) => r.binary.worst) }] },
    { id: "grafik-perbandingan", title: "Perbandingan average case: waktu vs n", yLabel: "ms per pencarian", series: [
      { name: "Linear", color: "#b3261e", values: rs.map((r) => r.linear.avg) },
      { name: "Binary", color: "#1f5fbf", values: rs.map((r) => r.binary.avg) }] },
    { id: "grafik-perbandingan-langkah", title: "Rata-rata jumlah perbandingan vs n", yLabel: "perbandingan", series: [
      { name: "Linear", color: "#b3261e", values: rs.map((r) => r.linear.cAvg) },
      { name: "Binary", color: "#1f5fbf", values: rs.map((r) => r.binary.cAvg) }] },
  ];
  const box = $("charts"); box.innerHTML = "";
  // Tahap 1: buat semua kotak dulu agar lebar grid sudah final. Tahap 2: baru gambar.
  const made = defs.map((d) => {
    const w = document.createElement("div"); w.className = "chartbox";
    const c = document.createElement("canvas"); c.setAttribute("role", "img"); c.setAttribute("aria-label", d.title);
    const a = document.createElement("a"); a.textContent = "Unduh PNG"; a.download = d.id + ".png"; a.href = "#";
    w.appendChild(c); w.appendChild(a); box.appendChild(w);
    a.addEventListener("click", () => { a.href = c.toDataURL("image/png"); });
    return { d, c };
  });
  made.forEach(({ d, c }) => drawLineChart(c, { title: d.title, xs, series: d.series, yLabel: d.yLabel }));
}

// ---------- 4. Markdown untuk README ----------
function toMarkdown(rs, ratios) {
  const head = "| n | Best (ms) | Average (ms) | Worst (ms) | Perbandingan Best | Perbandingan Avg | Perbandingan Worst |\n|---:|---:|---:|---:|---:|---:|---:|\n";
  const body = (k) => rs.map((r) => `| ${r.n} | ${fms(r[k].best)} | ${fms(r[k].avg)} | ${fms(r[k].worst)} | ${fc(r[k].cBest)} | ${fc(r[k].cAvg)} | ${fc(r[k].cWorst)} |`).join("\n");
  return `### 7.1 Linear Search (iteratif)\n\n${head}${body("linear")}\n\n` +
    `### 7.2 Binary Search (rekursif)\n\n${head}${body("binary")}\n\n` +
    `### 7.3 Biaya pengurutan awal (untuk Binary Search)\n\n| n | Waktu sorting (ms) |\n|---:|---:|\n` +
    rs.map((r) => `| ${r.n} | ${fms(r.sortMs)} |`).join("\n") + `\n\n` +
    `### 8.2 Rasio pertumbuhan (average case)\n\n| Perubahan n | Rasio waktu Linear | Rasio waktu Binary | Rasio perbandingan Linear | Rasio perbandingan Binary |\n|---|---:|---:|---:|---:|\n` +
    ratios.map((q) => `| ${q.from} → ${q.to} | ${q.lin.toFixed(2)} | ${q.bin.toFixed(2)} | ${q.linC.toFixed(2)} | ${q.binC.toFixed(2)} |`).join("\n") + "\n";
}

$("btnCopy").addEventListener("click", async () => {
  const t = $("mdOut");
  try { await navigator.clipboard.writeText(t.value); $("btnCopy").textContent = "Tersalin"; }
  catch (e) { t.select(); document.execCommand("copy"); $("btnCopy").textContent = "Tersalin"; }
  setTimeout(() => { $("btnCopy").textContent = "Salin Markdown"; }, 1500);
});
