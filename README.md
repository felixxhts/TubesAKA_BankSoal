# Tugas Besar Analisis Kompleksitas Algoritma (CAK2BAB2)

## Fitur Pencarian Karyawan Berdasarkan Employee ID (HRIS)
**Soal No. 69 — Linear Search (Iteratif) vs Binary Search (Rekursif)**

## Identitas Kelompok

| | | 
|---|---|
| **Kelompok** | Blaugrana |
| **Mata Kuliah** | Analisis Kompleksitas Algoritma |
| **Kelas** | SS1SE-08-REG-01 |
| **Dosen Pengampu** | Dewi Rahmawati |
| **Dataset** | Employee/HR Dataset (Kaggle: `ravindrasinghrana/employeedataset`) |
| **Kolom utama** | `Employee ID` (pendukung: `Title`, `Supervisor`) |
| **Tech stack** | `ISI, mis. HTML + JavaScript murni / Python + Flask` |

### Anggota

| No. | NIM | Nama | Kontribusi |
|---:|---|---|---|
| 1 | 108082500009 | Haditya Muyassar Rizki | `[Kontribusi]` |
| 2 | 108082500011 | Felix Theo Philus Hutasoit | `[Kontribusi]` |
| 3 | 108082530002 | Muh Faqri Mukaffi | `[Kontribusi]` |

---

## Daftar Isi
1. [Deskripsi Studi Kasus](#1-deskripsi-studi-kasus)
2. [Dataset dan Pra-pemrosesan](#2-dataset-dan-pra-pemrosesan)
3. [Alasan Relevansi Algoritma](#3-alasan-relevansi-algoritma)
4. [Arsitektur Aplikasi (Strategy Pattern)](#4-arsitektur-aplikasi-strategy-pattern)
5. [Implementasi Algoritma](#5-implementasi-algoritma)
6. [Metodologi Pengujian](#6-metodologi-pengujian)
7. [Hasil Pengujian](#7-hasil-pengujian)
8. [Analisis Kompleksitas: Teori vs Percobaan](#8-analisis-kompleksitas-teori-vs-percobaan)
9. [Mini ADR](#9-mini-adr-architecture-decision-record)
10. [Kesimpulan](#10-kesimpulan)
11. [Cara Menjalankan](#11-cara-menjalankan)
12. [Struktur Repositori](#12-struktur-repositori)

---

## 1. Deskripsi Studi Kasus

Aplikasi HRIS (*Human Resource Information System*) menyimpan data karyawan dalam jumlah besar. Staf HR sering perlu menemukan satu karyawan dengan cepat berdasarkan **Employee ID**.

> *"Sebagai staf HR, saya ingin mencari karyawan berdasarkan Employee ID dari data karyawan sintetis, sehingga saya bisa cepat menemukan data seorang karyawan saat dibutuhkan."*
Fitur yang dibangun:
- Import dataset dan tampilkan data karyawan (Employee ID, Title, Supervisor).
- Kolom input Employee ID dan **dropdown pemilihan algoritma** (Linear Search / Binary Search).
- Hasil pencarian menampilkan data karyawan, **jumlah perbandingan/langkah**, dan waktu eksekusi.
- Kedua algoritma diakses lewat satu kontrak yang sama (Strategy Pattern).

## 2. Dataset dan Pra-pemrosesan

- **Sumber:** Employee/HR Dataset (Kaggle), data karyawan sintetis.
- **Kolom dipakai:** `Employee ID`, `Title`, `Supervisor`.
- **Pembersihan:** `ISI (mis. baris tanpa Employee ID dibuang, ID duplikat dihapus agar kunci unik)`.
- **Ukuran data uji:** n = 100, 200, 400, 600, 800, 1000 (minimal 6 ukuran, rentang 100–1000).
- **Teknik pengambilan data:** *sampling* tanpa pengembalian dari dataset asli. Bila dataset kurang dari 1000 baris unik, gunakan duplikasi/bootstrap dengan ID dibuat unik. `ISI sesuai yang kalian pakai`.
- **Urutan data:**
  - Linear Search diuji pada data **apa adanya** (tidak perlu urut).
  - Binary Search memerlukan data **terurut berdasarkan Employee ID**. Pengurutan memakai **algoritma buatan sendiri** (`ISI: Merge Sort / Insertion Sort`), karena fungsi sort bawaan dilarang.

## 3. Alasan Relevansi Algoritma

**Linear Search (iteratif)** relevan karena:
- Data HRIS di sistem nyata sering **belum terurut** (urutan mengikuti waktu input), dan Linear Search bisa langsung dipakai tanpa persiapan.
- Cocok untuk daftar kecil atau pencarian yang jarang dilakukan, karena biaya persiapannya nol.
- Implementasi sederhana, mudah diaudit, dan tidak bergantung pada urutan data.

**Binary Search (rekursif)** relevan karena:
- **Employee ID adalah kunci unik dan dapat diurutkan** (numerik/leksikografis), sehingga cocok dengan prasyarat Binary Search.
- Pencarian berdasarkan ID adalah operasi yang **sangat sering diulang** di HRIS (buka profil, verifikasi, approval). Biaya pengurutan satu kali bisa dibagi ke banyak pencarian.
- Pembagian ruang pencarian menjadi dua bagian secara berulang sangat alami dinyatakan secara rekursif.

Memasangkan keduanya dalam satu fitur memungkinkan perbandingan nyata antara **biaya nol di depan tetapi lambat per pencarian** dan **biaya sorting di depan tetapi cepat per pencarian**.

## 4. Arsitektur Aplikasi (Strategy Pattern)

```
          +------------------+
          |  EmployeeSearch  |   <- konteks (kode pemanggil / UI)
          |  strategy        |
          +--------+---------+
                   | memakai
                   v
        +----------------------+
        |   SearchStrategy     |   <- kontrak: search(data, targetId)
        +----------+-----------+      -> { index, comparisons }
                   ^
        +----------+-----------+
        |                      |
+---------------+     +-----------------+
| LinearSearch  |     | BinarySearch    |
| (iteratif)    |     | (rekursif)      |
+---------------+     +-----------------+
```

Kode pemanggil hanya mengenal `SearchStrategy`. Mengganti algoritma tidak mengubah kode pemanggil, cukup mengganti objek strategi sesuai pilihan dropdown.

## 5. Implementasi Algoritma

> Contoh dalam JavaScript. Sesuaikan dengan bahasa/kode di repositori kalian.

### 5.1 Kontrak dan konteks

```javascript
// Kontrak: setiap strategi punya method search(data, targetId)
// Hasil: { index: number (-1 jika tidak ada), comparisons: number }
class SearchStrategy {
  search(data, targetId) { throw new Error("not implemented"); }
}

class EmployeeSearch {
  constructor(strategy) { this.strategy = strategy; }
  setStrategy(strategy) { this.strategy = strategy; }
  find(data, targetId) { return this.strategy.search(data, targetId); }
}
```

### 5.2 Linear Search (iteratif)

```javascript
class LinearSearch extends SearchStrategy {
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
}
```

### 5.3 Binary Search (rekursif)

```javascript
class BinarySearch extends SearchStrategy {
  search(data, targetId) {
    const counter = { comparisons: 0 };
    const index = this._bs(data, targetId, 0, data.length - 1, counter);
    return { index, comparisons: counter.comparisons };
  }

  _bs(data, target, low, high, counter) {
    if (low > high) return -1;                    // basis: tidak ditemukan
    const mid = low + Math.floor((high - low) / 2);
    counter.comparisons++;
    if (data[mid].employeeId === target) return mid;   // basis: ditemukan
    if (data[mid].employeeId < target)
      return this._bs(data, target, mid + 1, high, counter);
    return this._bs(data, target, low, mid - 1, counter);
  }
}
```

### 5.4 Pengurutan buatan sendiri (prasyarat Binary Search)

```javascript
// Merge Sort buatan sendiri (tanpa Array.prototype.sort)
function mergeSortById(arr) {
  if (arr.length <= 1) return arr;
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
```

Tidak ada fungsi `sort`, `indexOf`, `find`, `includes`, `binarySearch` bawaan maupun library pihak ketiga pada logika algoritma.

## 6. Metodologi Pengujian

**Pengukuran waktu.** `performance.now()` dipanggil **hanya di sekitar eksekusi algoritma** (tanpa memasukkan waktu render UI, parsing dataset, atau pengurutan awal).

**Stabilitas pengukuran.** Pada n kecil, satu pencarian berlangsung kurang dari 1 ms sehingga hasilnya penuh derau. Karena itu, setiap titik data diukur dengan **mengulang pencarian sebanyak R kali** (`R = ISI, mis. 10.000`) di dalam satu pengukuran, lalu waktu dibagi R. Pengukuran diulang `ISI, mis. 5–10` kali dan diambil **median**.


```javascript
function benchmark(strategy, data, target, R = 10000) {
  const t0 = performance.now();
  for (let r = 0; r < R; r++) strategy.search(data, target);
  const t1 = performance.now();
  return (t1 - t0) / R;          // ms per pencarian
}
```

**Skenario uji** (ditentukan sendiri, beserta alasannya):

| Skenario | Linear Search | Binary Search | Alasan |
|---|---|---|---|
| **Best case** | Target di indeks pertama | Target tepat di elemen tengah | Pencarian selesai pada perbandingan pertama (1 langkah) |
| **Average case** | Target acak (rata-rata dari banyak target acak yang ada di data) | Target acak (rata-rata dari banyak target acak yang ada di data) | Mewakili pemakaian nyata: staf HR mencari karyawan mana saja |
| **Worst case** | Target di indeks terakhir **atau** tidak ada | Target tidak ada (atau di daun terdalam) | Seluruh data dipindai / seluruh tingkat pembagian dilalui |

**Ukuran data:** n = 100, 200, 400, 600, 800, 1000.
**Lingkungan uji:** `ISI: CPU, RAM, OS, browser/versi, versi runtime`.

## 7. Hasil Pengujian

### 7.1 Linear Search (iteratif)

| n | Best (ms) | Average (ms) | Worst (ms) | Perbandingan Best | Perbandingan Avg | Perbandingan Worst |
|---:|---:|---:|---:|---:|---:|---:|
| 100 | 0.00000 | 0.00007 | 0.00010 | 1 | 51 | 100 |
| 200 | 0.00000 | 0.00010 | 0.00022 | 1 | 101.41 | 200 |
| 400 | 0.00000 | 0.00020 | 0.00040 | 1 | 204.22 | 400 |
| 600 | 0.00000 | 0.00030 | 0.00060 | 1 | 301.93 | 600 |
| 800 | 0.00000 | 0.00042 | 0.00077 | 1 | 407.07 | 800 |
| 1000 | 0.00000 | 0.00050 | 0.00097 | 1 | 509.30 | 1000 |

### 7.2 Binary Search (rekursif)

| n | Best (ms) | Average (ms) | Worst (ms) | Perbandingan Best | Perbandingan Avg | Perbandingan Worst |
|---:|---:|---:|---:|---:|---:|---:|
| 100 | 0.00000 | 0.00005 | 0.00007 | 1 | 5.95 | 7 |
| 200 | 0.00000 | 0.00005 | 0.00007 | 1 | 6.84 | 8 |
| 400 | 0.00000 | 0.00007 | 0.00008 | 1 | 7.71 | 9 |
| 600 | 0.00000 | 0.00007 | 0.00010 | 1 | 8.42 | 10 |
| 800 | 0.00000 | 0.00007 | 0.00010 | 1 | 8.69 | 10 |
| 1000 | 0.00000 | 0.00007 | 0.00010 | 1 | 9.13 | 10 |

### 7.3 Biaya pengurutan awal (untuk Binary Search)

| n | Waktu sorting (ms) |
|---:|---:|
| 100 | 0.00000 |
| 200 | 0.00000 |
| 400 | 0.00000 |
| 600 | 0.10000 |
| 800 | 0.20000 |
| 1000 | 0.20000 |

### 8.2 Rasio pertumbuhan (average case)

| Perubahan n | Rasio waktu Linear | Rasio waktu Binary | Rasio perbandingan Linear | Rasio perbandingan Binary |
|---|---:|---:|---:|---:|
| 100 → 200 | 1.50 | 1.00 | 1.99 | 1.15 |
| 200 → 400 | 2.00 | 1.33 | 2.01 | 1.13 |

### 7.4 Grafik

![Grafik Linear Search](./grafik-Linear.png)
![Grafik Binary Search](./grafik-Binary.png)
![Perbandingan Average Case](./grafik-Perbandingan.png)
![Perbandingan Average Case](./grafik-perbandingan-langkah.png)


## 8. Analisis Kompleksitas: Teori vs Percobaan

### 8.1 Analisis teori

**Linear Search**

| Skenario | Jumlah perbandingan | Kelas kompleksitas |
|---|---|---|
| Best | 1 | **O(1)** |
| Average | (n + 1) / 2 | **O(n)** |
| Worst | n | **O(n)** |

Ruang tambahan: **O(1)** (iteratif, hanya variabel penghitung).

**Binary Search (rekursif)**

Relasi rekurens: T(n) = T(n/2) + O(1), dengan T(1) = O(1). Dengan Teorema Master (a = 1, b = 2, d = 0) diperoleh T(n) = Θ(log n).

| Skenario | Jumlah perbandingan | Kelas kompleksitas |
|---|---|---|
| Best | 1 | **O(1)** |
| Average | ≈ log₂ n − 1 | **O(log n)** |
| Worst | ⌊log₂ n⌋ + 1 | **O(log n)** |

Ruang tambahan: **O(log n)** karena kedalaman *call stack* rekursi.

**Biaya persiapan Binary Search:** pengurutan dengan Merge Sort memakan **O(n log n)** waktu (dilakukan sekali).

Nilai teoritis untuk ukuran uji (worst case Binary Search = ⌊log₂ n⌋ + 1):

| n | Linear worst (n) | Binary worst |
|---:|---:|---:|
| 100 | 100 | 7 |
| 200 | 200 | 8 |
| 400 | 400 | 9 |
| 600 | 600 | 10 |
| 800 | 800 | 10 |
| 1000 | 1000 | 10 |

### 8.2 Menentukan kelas kompleksitas dari data percobaan

Cara yang dipakai: **rasio pertumbuhan** ketika n dilipatduakan (100 → 200 → 400).

- Bila O(n): T(2n) / T(n) ≈ **2**.
- Bila O(log n): T(2n) / T(n) ≈ **(log n + 1) / log n**, yaitu hanya sedikit di atas 1 (mis. 7 → 8 → 9 perbandingan).
- Bila O(1): rasio ≈ **1**.

| Perubahan n | Rasio Linear (avg) | Rasio Binary (avg) |
|---|---:|---:|
| 100 → 200 | `ISI` | `ISI` |
| 200 → 400 | `ISI` | `ISI` |
| 400 → 800 | `ISI` | `ISI` |

Bisa ditambah regresi sederhana (mis. R² terhadap model `a·n` untuk Linear dan `a·log₂n` untuk Binary).

### 8.3 Perbandingan teori vs percobaan

Isi dengan temuan nyata dari data kalian. Poin-poin yang perlu dibahas:

1. **Linear Search:** apakah kurva best case datar (O(1)), dan average/worst naik linear? Apakah rasio worst ≈ 2 saat n dilipatduakan? Apakah average ≈ setengah worst?
2. **Binary Search:** apakah kurva ketiga skenario hampir datar dan naik sangat landai? Apakah jumlah perbandingan sesuai ⌊log₂ n⌋ + 1?
3. **Titik silang:** pada n berapa Binary Search mulai terasa lebih cepat daripada Linear Search? Pada n kecil, selisihnya bisa tidak terlihat.
4. **Penyimpangan dari teori** dan penyebabnya, misalnya:
   - *Overhead* pemanggilan fungsi rekursif (Binary Search punya biaya per langkah yang lebih besar dari satu iterasi Linear Search).
   - Derau pengukuran, *garbage collection*, optimasi JIT, dan *warm-up* mesin JavaScript.
   - Resolusi `performance.now()` yang dibatasi browser.
   - Pengaruh *cache* CPU pada n kecil, sehingga semua data muat di cache.
5. **Kesimpulan:** apakah hasil percobaan mendukung teori, dan seberapa kuat.

## 9. Mini ADR (Architecture Decision Record)

**Judul:** Pemilihan algoritma pencarian berdasarkan Employee ID

**Status:** Diterima

**Konteks.** Fitur pencarian karyawan dipakai berulang oleh staf HR. Employee ID adalah kunci unik. Data awal tidak dijamin terurut, dan Binary Search mensyaratkan data terurut sehingga ada biaya pengurutan di depan.

**Opsi.**
1. Linear Search: tanpa persiapan, O(n) per pencarian.
2. Binary Search: perlu pengurutan O(n log n) sekali, lalu O(log n) per pencarian.

**Analisis titik impas.** Misalkan q = jumlah pencarian yang dilakukan pada data yang sama.

- Biaya total Linear: q · n/2 (average).
- Biaya total Binary: n · log₂n (sorting) + q · log₂n.
- Binary lebih hemat bila q > n·log₂n / (n/2 − log₂n).

Untuk n = 1000: sorting ≈ 1000 × 10 ≈ 10.000 perbandingan; hemat per pencarian ≈ 500 − 10 = 490. Maka titik impas ≈ **q > 20 pencarian**. Angka ini bersifat perkiraan dalam hitungan perbandingan; titik impas dalam waktu nyata dapat bergeser karena *overhead* rekursi dan sorting (cocokkan dengan hasil tabel 7.3 kalian).

**Keputusan.**
- **Linear Search cukup dipakai** bila: data kecil (puluhan–ratusan), pencarian jarang dilakukan (sekali-dua kali), data sering berubah (sehingga selalu perlu diurutkan ulang), atau data tidak bisa/ tidak perlu diurutkan.
- **Binary Search lebih unggul** bila: data besar, pencarian sering dan berulang pada data yang relatif stabil, sehingga biaya sorting sekali dapat diamortisasi. Untuk HRIS, pola ini sesuai dengan pencarian profil harian oleh banyak staf.
- **Rekomendasi:** simpan data karyawan dalam keadaan terurut berdasarkan Employee ID (urut saat import, sisipkan baru pada posisi yang tepat) dan gunakan Binary Search sebagai default; Linear Search tetap tersedia sebagai pembanding/cadangan.

**Konsekuensi.** Kinerja pencarian stabil O(log n) dan skalabel, dengan *trade-off*: harus menjaga data tetap terurut, ada biaya tambahan pada penambahan data baru, dan penggunaan memori *stack* O(log n) untuk rekursi (tidak signifikan untuk n yang dipakai).

## 10. Kesimpulan

`ISI setelah data terkumpul.` Kerangka:
1. Linear Search terbukti O(n) (best O(1)); waktunya naik berbanding lurus dengan n.
2. Binary Search terbukti O(log n) (best O(1)); waktunya hampir datar saat n membesar.
3. Hasil percobaan `sesuai/sebagian menyimpang` dari teori karena `alasan`.
4. Binary Search direkomendasikan untuk HRIS dengan pencarian berulang pada data stabil, sedangkan Linear Search cukup untuk data kecil atau pencarian tunggal.

## 11. Cara Menjalankan

```bash
git clone <URL-REPO>
cd <nama-folder>
# ISI sesuai tech stack, contoh untuk web statis:
# buka index.html di browser
# atau
# npx serve .        # (hanya untuk menyajikan file, bukan untuk algoritma)
```

Langkah memakai aplikasi:
1. Buka aplikasi di `http://localhost:8000` atau `https://sixties-translate-manned.ngrok-free.dev`.
2. Muat data (n yang dipilih).
3. Masukkan Employee ID, pilih algoritma pada dropdown, klik **Cari**.
4. Lihat hasil, jumlah perbandingan, dan waktu eksekusi.
5. Jalankan menu **Benchmark** untuk menghasilkan tabel dan grafik pengujian.

## 12. Struktur Repositori

```
.
├── README.md
├── index.html
├── src/
│   ├── strategy/
│   │   ├── SearchStrategy.js
│   │   ├── LinearSearch.js
│   │   └── BinarySearch.js
│   ├── sort/mergeSort.js
│   ├── data/employees.json     # hasil sampling dari dataset
│   └── benchmark.js
└── docs/
    ├── grafik-linear.png
    ├── grafik-binary.png
    └── grafik-perbandingan.png
```

## Referensi

- Dataset: Employee/HR Dataset, Kaggle (`ravindrasinghrana/employeedataset`).
- Cormen, T. H., et al. *Introduction to Algorithms* (bab Divide and Conquer, Binary Search, Master Theorem).
- Gamma, E., et al. *Design Patterns* (Strategy Pattern).
