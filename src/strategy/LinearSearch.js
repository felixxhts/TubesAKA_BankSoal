// Linear Search (ITERATIF) - tanpa indexOf/find/includes bawaan.
class LinearSearch extends SearchStrategy {
  get name() { return "Linear Search (iteratif)"; }
  get requiresSorted() { return false; }

  search(data, targetId) {
    let comparisons = 0;
    for (let i = 0; i < data.length; i++) {
      comparisons++;
      if (data[i].employeeId === targetId) {
        return { index: i, comparisons };
      }
    }
    return { index: -1, comparisons };
  }

  // Jejak langkah untuk penjelasan di UI (tidak ikut diukur waktunya).
  trace(data, targetId) {
    const steps = [];
    for (let i = 0; i < data.length; i++) {
      const same = data[i].employeeId === targetId;
      steps.push({ i, id: data[i].employeeId, same });
      if (same) break;
    }
    return steps;
  }
}
