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
