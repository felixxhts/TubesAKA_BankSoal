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

<!--## 10. Kesimpulan

`ISI setelah data terkumpul.` Kerangka:
1. Linear Search terbukti O(n) (best O(1)); waktunya naik berbanding lurus dengan n.
2. Binary Search terbukti O(log n) (best O(1)); waktunya hampir datar saat n membesar.
3. Hasil percobaan `sesuai/sebagian menyimpang` dari teori karena `alasan`.
4. Binary Search direkomendasikan untuk HRIS dengan pencarian berulang pada data stabil, sedangkan Linear Search cukup untuk data kecil atau pencarian tunggal.
-->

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

> **Isi tabel di bawah dari output aplikasi kalian.** Satuan: milidetik (ms) per satu pencarian. Sertakan juga rata-rata jumlah perbandingan agar analisisnya tidak bergantung pada derau waktu.

### 7.1 Linear Search (iteratif)

| n | Best (ms) | Average (ms) | Worst (ms) | Perbandingan Best | Perbandingan Avg | Perbandingan Worst |
|---:|---:|---:|---:|---:|---:|---:|
| 100 | | | | | | |
| 200 | | | | | | |
| 400 | | | | | | |
| 600 | | | | | | |
| 800 | | | | | | |
| 1000 | | | | | | |

### 7.2 Binary Search (rekursif)

| n | Best (ms) | Average (ms) | Worst (ms) | Perbandingan Best | Perbandingan Avg | Perbandingan Worst |
|---:|---:|---:|---:|---:|---:|---:|
| 100 | | | | | | |
| 200 | | | | | | |
| 400 | | | | | | |
| 600 | | | | | | |
| 800 | | | | | | |
| 1000 | | | | | | |

### 7.3 Biaya pengurutan awal (untuk Binary Search)

| n | Waktu sorting (ms) |
|---:|---:|
| 100 | |
| 200 | |
| 400 | |
| 600 | |
| 800 | |
| 1000 | |

### 7.4 Grafik

Tambahkan grafik (waktu eksekusi vs ukuran data) sebagai gambar di folder `docs/` lalu tautkan:

```markdown
![Grafik Linear Search](docs/grafik-linear.png)
![Grafik Binary Search](docs/grafik-binary.png)
![Perbandingan Average Case](docs/grafik-perbandingan.png)
```

Disarankan tiga grafik: (1) Linear Search tiga skenario, (2) Binary Search tiga skenario, (3) perbandingan keduanya pada average case. Untuk menunjukkan perbedaan bentuk kurva, boleh ditambah grafik jumlah perbandingan vs n.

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
