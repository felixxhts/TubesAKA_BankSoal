// Benchmark: waktu diukur HANYA di sekitar eksekusi algoritma pencarian.
const BENCH_SIZES = [100, 200, 400, 600, 800, 1000];

function medianOf(values) {
  const s = sortNumbers(values);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

// Rata-rata waktu (ms) per pencarian: ulangi R kali, ulangi `repeats` kali, ambil median.
function timeStrategy(strategy, data, targets, R, repeats) {
  const warm = R < 500 ? R : 500;
  for (let i = 0; i < warm; i++) strategy.search(data, targets[i % targets.length]);   // pemanasan JIT
  const times = [];
  for (let rep = 0; rep < repeats; rep++) {
    const t0 = performance.now();
    for (let r = 0; r < R; r++) strategy.search(data, targets[r % targets.length]);
    const t1 = performance.now();
    times.push((t1 - t0) / R);
  }
  return medianOf(times);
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

    // biaya pengurutan (median 5 kali)
    const sortTimes = [];
    let sorted = null;
    for (let k = 0; k < 5; k++) {
      const t0 = performance.now();
      sorted = mergeSortById(data);
      sortTimes.push(performance.now() - t0);
    }
    const sortMs = medianOf(sortTimes);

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
