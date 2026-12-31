// Benchmark: waktu diukur HANYA di sekitar eksekusi algoritma pencarian.
const BENCH_SIZES = [100, 200, 400, 600, 800, 1000];

function medianOf(values) {
  const s = sortNumbers(values);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

// Kalibrasi: naikkan R sampai total waktu satu putaran >= minMs, agar jauh di atas resolusi timer.
function calibrateR(strategy, data, targets, startR, minMs) {
  let R = startR;
  for (let guard = 0; guard < 40; guard++) {
    const t0 = performance.now();
    for (let r = 0; r < R; r++) strategy.search(data, targets[r % targets.length]);
    const el = performance.now() - t0;
    if (el >= minMs || R >= 8000000) return R;
    R = el <= 0 ? R * 16 : Math.min(8000000, Math.ceil(R * Math.max(2, (minMs * 1.25) / el)));
  }
  return R;
}

// Waktu per satu pencarian = (waktu_akhir - waktu_awal) / R, diulang `repeats` kali, diambil median.
// Mengembalikan juga R dan total waktu agar rumusnya bisa ditampilkan.
function measureDetailed(strategy, data, targets, startR, repeats, minMs) {
  const R = calibrateR(strategy, data, targets, startR, minMs);   // sekaligus pemanasan JIT
  const totals = [];
  for (let rep = 0; rep < repeats; rep++) {
    const t0 = performance.now();
    for (let r = 0; r < R; r++) strategy.search(data, targets[r % targets.length]);
    const t1 = performance.now();
    totals.push(t1 - t0);
  }
  const totalMs = medianOf(totals);
  return { R, repeats, totalMs, perMs: totalMs / R };
}

function timeStrategy(strategy, data, targets, R, repeats) {
  return measureDetailed(strategy, data, targets, R, repeats, 3).perMs;
}

// Waktu pengurutan: ulangi sort beberapa kali dalam satu pengukuran lalu bagi.
function measureSort(data) {
  let R = 1;
  for (let guard = 0; guard < 30; guard++) {
    const t0 = performance.now();
    for (let r = 0; r < R; r++) mergeSortById(data);
    const el = performance.now() - t0;
    if (el >= 5 || R >= 100000) break;
    R = el <= 0 ? R * 16 : Math.ceil(R * Math.max(2, 6 / el));
  }
  const totals = [];
  for (let k = 0; k < 5; k++) {
    const t0 = performance.now();
    for (let r = 0; r < R; r++) mergeSortById(data);
    totals.push(performance.now() - t0);
  }
  return medianOf(totals) / R;
}

// Rata-rata jumlah perbandingan atas semua target (tidak diukur waktunya).
function avgComparisons(strategy, data, targets) {
  let sum = 0;
  for (let i = 0; i < targets.length; i++) sum += strategy.search(data, targets[i]).comparisons;
  return sum / targets.length;
}

function randomTargets(data, k, rng) {
  const t = [];
  for (let i = 0; i < k; i++) t.push(data[Math.floor(rng() * data.length)].employeeId);
  return t;
}

// ID yang pasti tidak ada (lebih besar dari semua ID).
function absentId(data) {
  let maxNum = 0, hasString = false;
  for (let i = 0; i < data.length; i++) {
    const id = data[i].employeeId;
    if (typeof id === "number") { if (id > maxNum) maxNum = id; } else hasString = true;
  }
  return hasString ? "\uffff" : maxNum + 1;
}

function scenarioRow(strategy, data, bestTarget, worstTarget, avgTargets, R, repeats) {
  return {
    best: timeStrategy(strategy, data, [bestTarget], R, repeats),
    avg: timeStrategy(strategy, data, avgTargets, R, repeats),
    worst: timeStrategy(strategy, data, [worstTarget], R, repeats),
    cBest: strategy.search(data, bestTarget).comparisons,
    cAvg: avgComparisons(strategy, data, avgTargets),
    cWorst: strategy.search(data, worstTarget).comparisons,
  };
}

const nextFrame = () => new Promise((res) => setTimeout(res, 0));

// pool: karyawan hasil import. opts: {R, repeats, seed, sizes}
async function runBenchmark(pool, opts, onProgress) {
  const R = opts.R, repeats = opts.repeats, sizes = opts.sizes || BENCH_SIZES;
  const linear = new LinearSearch(), binary = new BinarySearch();
  const results = [];
  for (let s = 0; s < sizes.length; s++) {
    const n = sizes[s];
    const rng = mulberry32(opts.seed + n);
    const data = sampleEmployees(pool, n, rng);       // urutan acak (data apa adanya)
    const bootstrapped = data.some((e) => e.synthetic);

    // biaya pengurutan (waktu per satu kali sort, dari pengulangan)
    const sortMs = measureSort(data);
    const sorted = mergeSortById(data);

    const avgTargets = randomTargets(data, 100, rng);
    const absent = absentId(data);
    const mid = Math.floor((n - 1) / 2);

    const lin = scenarioRow(linear, data, data[0].employeeId, data[n - 1].employeeId, avgTargets, R, repeats);
    const bin = scenarioRow(binary, sorted, sorted[mid].employeeId, absent, avgTargets, R, repeats);
    results.push({ n, sortMs, linear: lin, binary: bin, bootstrapped });
    if (onProgress) onProgress(s + 1, sizes.length, n);
    await nextFrame();
  }
  return results;
}
