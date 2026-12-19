// Kontrak Strategy Pattern.
// search(data, targetId) -> { index: number (-1 jika tidak ada), comparisons: number }
class SearchStrategy {
  get name() { return "SearchStrategy"; }
  get requiresSorted() { return false; }
  search(data, targetId) { throw new Error("search() belum diimplementasikan"); }
}

// Konteks: kode pemanggil hanya mengenal SearchStrategy.
class EmployeeSearch {
  constructor(strategy) { this.strategy = strategy; }
  setStrategy(strategy) { this.strategy = strategy; }
  find(data, targetId) { return this.strategy.search(data, targetId); }
}
