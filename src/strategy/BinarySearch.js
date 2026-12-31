// Binary Search (REKURSIF) - data HARUS terurut naik berdasarkan employeeId.
class BinarySearch extends SearchStrategy {
  get name() { return "Binary Search (rekursif)"; }
  get requiresSorted() { return true; }

  search(data, targetId) {
    const counter = { comparisons: 0 };
    const index = this._bs(data, targetId, 0, data.length - 1, counter);
    return { index, comparisons: counter.comparisons };
  }

  _bs(data, target, low, high, counter) {
    if (low > high) return -1;                              // basis: tidak ditemukan
    const mid = low + Math.floor((high - low) / 2);
    counter.comparisons++;
    const midId = data[mid].employeeId;
    if (midId === target) return mid;                       // basis: ditemukan
    if (midId < target) return this._bs(data, target, mid + 1, high, counter);
    return this._bs(data, target, low, mid - 1, counter);
  }

  // Jejak langkah rekursi untuk penjelasan di UI (tidak ikut diukur waktunya).
  trace(data, targetId) {
    const steps = [];
    let low = 0, high = data.length - 1;
    while (low <= high) {
      const mid = low + Math.floor((high - low) / 2);
      const midId = data[mid].employeeId;
      const act = midId === targetId ? "ditemukan" : (midId < targetId ? "cari kanan: low = mid + 1" : "cari kiri: high = mid - 1");
      steps.push({ low, high, mid, id: midId, act });
      if (midId === targetId) break;
      if (midId < targetId) low = mid + 1; else high = mid - 1;
    }
    return steps;
  }
}
