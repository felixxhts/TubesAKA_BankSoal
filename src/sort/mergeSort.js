// Merge Sort buatan sendiri (tanpa Array.prototype.sort) untuk menyiapkan data Binary Search.
function mergeSortById(arr) {
  if (arr.length <= 1) return arr.slice();
  const mid = Math.floor(arr.length / 2);
  const left = mergeSortById(arr.slice(0, mid));
  const right = mergeSortById(arr.slice(mid));
  const out = [];
  let i = 0, j = 0;
  while (i < left.length && j < right.length) {
    if (left[i].employeeId <= right[j].employeeId) out.push(left[i++]);
    else out.push(right[j++]);
  }
  while (i < left.length) out.push(left[i++]);
  while (j < right.length) out.push(right[j++]);
  return out;
}

// Insertion sort kecil untuk array angka (dipakai menghitung median benchmark).
function sortNumbers(a) {
  const r = a.slice();
  for (let i = 1; i < r.length; i++) {
    const k = r[i];
    let j = i - 1;
    while (j >= 0 && r[j] > k) { r[j + 1] = r[j]; j--; }
    r[j + 1] = k;
  }
  return r;
}
