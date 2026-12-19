// Antarmuka: memuat data, mencari (Strategy Pattern), benchmark, grafik, dan ekspor Markdown.
const $ = (id) => document.getElementById(id);
const state = { pool: [], poolLabel: "", data: [], sorted: [], search: new EmployeeSearch(new LinearSearch()), results: null };
const strategies = { linear: new LinearSearch(), binary: new BinarySearch() };

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function setStatus(el, msg, cls) { el.textContent = msg; el.className = "status " + (cls || ""); }
const fms = (v) => v.toFixed(5);
const fc = (v) => (Number.isInteger(v) ? String(v) : v.toFixed(2));

// ---------- 1. Data ----------
(function initSizes() {
  $("selN").innerHTML = BENCH_SIZES.map((n) => `<option value="${n}"${n === 1000 ? " selected" : ""}>${n}</option>`).join("");
})();

function setPool(pool, label, note) {
  state.pool = pool; state.poolLabel = label;
  $("btnLoad").disabled = pool.length === 0;
  setStatus($("dataStatus"), `${label}: ${pool.length} karyawan dengan ID unik. ${note || ""}`, pool.length >= 1000 ? "ok" : "warn");
  loadSample();
}

function loadSample() {
  if (!state.pool.length) return;
  const n = Number($("selN").value);
  const rng = mulberry32(Number($("inpSeed").value) + n);
  state.data = sampleEmployees(state.pool, n, rng);
  state.sorted = mergeSortById(state.data);                 // pengurutan buatan sendiri
  const boot = state.data.some((e) => e.synthetic) && !state.poolLabel.startsWith("Data demo");
  renderPreview(boot);
  $("btnSearch").disabled = false;
  $("btnBench").disabled = false;
  $("searchOut").innerHTML = "";
}

function renderPreview(boot) {
  const rows = state.data.slice(0, 8).map((e) =>
    `<tr><td class="num">${esc(e.employeeId)}</td><td class="t">${esc(e.title)}</td><td class="t">${esc(e.supervisor)}</td></tr>`).join("");
  $("preview").innerHTML =
    `<p class="note">Sampel aktif: ${state.data.length} karyawan (8 baris pertama, urutan acak)${boot ? ". Data asli kurang dari n, sebagian baris hasil bootstrap dengan ID baru." : "."}</p>` +
    `<table><thead><tr><th>Employee ID</th><th class="t">Title</th><th class="t">Supervisor</th></tr></thead><tbody>${rows}</tbody></table>`;
}

$("csvFile").addEventListener("change", (ev) => {
  const f = ev.target.files[0];
  if (!f) return;
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const { employees, dropped } = rowsToEmployees(parseCSV(String(rd.result)));
      if (!employees.length) throw new Error("Tidak ada baris dengan Employee ID.");
      const note = (dropped ? `${dropped} baris dibuang (ID kosong/duplikat). ` : "") +
        (employees.length < 1000 ? "Kurang dari 1000 baris unik: ukuran besar memakai bootstrap." : "");
      setPool(employees, "CSV asli (" + f.name + ")", note);
    } catch (e) { setStatus($("dataStatus"), "Gagal membaca CSV: " + e.message, "bad"); }
  };
  rd.readAsText(f);
});

$("btnDemo").addEventListener("click", () => {
  setPool(makeDemoEmployees(1000, mulberry32(7)), "Data demo (sintetis)", "Bukan dataset asli.");
});
$("btnLoad").addEventListener("click", loadSample);
$("selN").addEventListener("change", loadSample);

// ---------- 2. Pencarian ----------
$("btnSearch").addEventListener("click", doSearch);
$("inpId").addEventListener("keydown", (e) => { if (e.key === "Enter") doSearch(); });

function doSearch() {
  const raw = $("inpId").value.trim();
  if (raw === "") { $("searchOut").innerHTML = `<div class="result miss">Masukkan Employee ID.</div>`; return; }
  const target = /^\d+$/.test(raw) ? Number(raw) : raw;
  const strategy = strategies[$("selAlgo").value];
  state.search.setStrategy(strategy);                       // ganti algoritma tanpa ubah kode pemanggil
  const data = strategy.requiresSorted ? state.sorted : state.data;

  const t0 = performance.now();
  const res = state.search.find(data, target);               // waktu hanya di sekitar algoritma
  const t1 = performance.now();

  const ms = (t1 - t0).toFixed(5);
  if (res.index < 0) {
    $("searchOut").innerHTML = `<div class="result miss"><strong>Employee ID ${esc(raw)} tidak ditemukan.</strong>
      <dl><dt>Algoritma</dt><dd>${esc(strategy.name)}</dd><dt>Perbandingan</dt><dd>${res.comparisons}</dd><dt>Waktu</dt><dd>${ms} ms</dd></dl></div>`;
  } else {
    const e = data[res.index];
    $("searchOut").innerHTML = `<div class="result"><strong>Ditemukan pada indeks ${res.index}.</strong>
      <dl><dt>Employee ID</dt><dd>${esc(e.employeeId)}</dd><dt>Title</dt><dd>${esc(e.title)}</dd><dt>Supervisor</dt><dd>${esc(e.supervisor)}</dd>
      <dt>Algoritma</dt><dd>${esc(strategy.name)}</dd><dt>Perbandingan</dt><dd>${res.comparisons}</dd><dt>Waktu</dt><dd>${ms} ms</dd></dl></div>`;
  }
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
      setStatus($("benchStatus"), `Selesai n = ${n} (${done}/${total})`, "");
    });
    state.results = results;
    const boot = results.some((r) => r.bootstrapped) && !state.poolLabel.startsWith("Data demo");
    setStatus($("benchStatus"), `Selesai. Sumber: ${state.poolLabel}, R = ${R}, median dari ${rep} pengukuran.` +
      (boot ? " Catatan: ukuran besar memakai bootstrap." : "") +
      (state.poolLabel.startsWith("Data demo") ? " Ini data demo, bukan dataset asli." : ""), state.poolLabel.startsWith("Data demo") ? "warn" : "ok");
    renderResults(results);
  } catch (e) {
    setStatus($("benchStatus"), "Benchmark gagal: " + e.message, "bad");
  }
  $("prog").hidden = true; $("btnBench").disabled = false;
});

function table(title, head, rows) {
  return `<h3>${title}</h3><div class="tablewrap"><table><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>` +
    rows.map((r) => `<tr>${r.map((c) => `<td class="num">${c}</td>`).join("")}</tr>`).join("") + `</tbody></table></div>`;
}

function ratioRows(results) {
  const out = [];
  for (let i = 0; i + 1 < results.length; i++) {
    const a = results[i], b = results[i + 1];
    if (b.n !== a.n * 2) continue;                          // hanya pasangan n yang dilipatduakan
    out.push({ from: a.n, to: b.n, lin: b.linear.avg / a.linear.avg, bin: b.binary.avg / a.binary.avg,
               linC: b.linear.cAvg / a.linear.cAvg, binC: b.binary.cAvg / a.binary.cAvg });
  }
  return out;
}

function renderResults(rs) {
  const head = ["n", "Best (ms)", "Average (ms)", "Worst (ms)", "Perb. Best", "Perb. Avg", "Perb. Worst"];
  const rowsOf = (k) => rs.map((r) => [r.n, fms(r[k].best), fms(r[k].avg), fms(r[k].worst), fc(r[k].cBest), fc(r[k].cAvg), fc(r[k].cWorst)]);
  const ratios = ratioRows(rs);
  $("benchOut").innerHTML =
    table("Linear Search (iteratif)", head, rowsOf("linear")) +
    table("Binary Search (rekursif)", head, rowsOf("binary")) +
    table("Biaya pengurutan awal (Merge Sort, untuk Binary Search)", ["n", "Waktu sorting (ms)"], rs.map((r) => [r.n, fms(r.sortMs)])) +
    table("Rasio pertumbuhan saat n dilipatduakan (average case)", ["Perubahan n", "Rasio waktu Linear", "Rasio waktu Binary", "Rasio perb. Linear", "Rasio perb. Binary"],
      ratios.map((q) => [`${q.from} → ${q.to}`, q.lin.toFixed(2), q.bin.toFixed(2), q.linC.toFixed(2), q.binC.toFixed(2)])) +
    `<h3>Grafik</h3><div class="charts" id="charts"></div>`;
  drawCharts(rs);
  $("mdOut").value = toMarkdown(rs, ratios);
  $("secMd").hidden = false;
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
  defs.forEach((d) => {
    const w = document.createElement("div"); w.className = "chartbox";
    const c = document.createElement("canvas"); c.setAttribute("role", "img"); c.setAttribute("aria-label", d.title);
    const a = document.createElement("a"); a.textContent = "Unduh PNG"; a.download = d.id + ".png"; a.href = "#";
    w.appendChild(c); w.appendChild(a); box.appendChild(w);
    drawLineChart(c, { title: d.title, xs, series: d.series, yLabel: d.yLabel });
    a.addEventListener("click", () => { a.href = c.toDataURL("image/png"); });
  });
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
