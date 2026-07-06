# 🌱 AgriSense v1.8 — Smart Farming Monitoring System

> IoT-Based Agricultural Monitoring System with Data Analytics and Web-Based Visualization  
> **Taslim · NRP 3322600022 · Sains Data Terapan PENS · 2026**

---

## 📁 Struktur Project

```
SMART-DASHBOARD-CLEAN - ENGLISH/
│
├── backend/                          # Python Backend & ML Pipeline
│   ├── venv/                         # Virtual environment Python
│   ├── ambil_data_terbaru.py         # Ambil data terbaru dari Firebase
│   ├── automation_scheduler.py       # Scheduler otomasi irigasi & lampu
│   ├── check_versions.py             # Cek versi library
│   ├── code_pengujian_lampu.py       # Script pengujian aktuator lampu
│   ├── code_pengujian_pompa.py       # Script pengujian aktuator pompa
│   ├── converted_smart_farming_data.json  # Data hasil konversi
│   ├── Data_Preprocessing_Analysis.ipynb  # Notebook analisis & preprocessing
│   ├── data_terbaru.json             # Cache data sensor terbaru
│   ├── evaluate_models.py            # Evaluasi & perbandingan 4 model ML
│   ├── predict_soil.py               # Prediksi kelembaban tanah manual
│   ├── realtime_prediction_scheduler.py   # Scheduler prediksi real-time (16 langkah)
│   ├── rf_model_plot1.pkl            # Model Random Forest Plot 1 (terlatih)
│   ├── rf_model_plot2.pkl            # Model Random Forest Plot 2 (terlatih)
│   ├── serviceAccountKey.json        # Firebase service account key
│   ├── tabel_validasi_sampel.csv     # Data validasi lapangan 108 record
│   ├── test_api_speed.py             # Test kecepatan API Firebase
│   ├── test_pump.py                  # Test kontrol pompa manual
│   ├── train_and_save_models.py      # Training & simpan model RF
│   ├── visualize_raw_trend.py        # Visualisasi tren data mentah
│   └── *.png                         # Grafik hasil analisis
│
├── mock up/pages/                    # Mockup halaman (referensi desain)
│   └── index.js
│
├── node_modules/                     # Dependensi Node.js (frontend)
├── public/                           # Asset statis frontend
├── src/                              # Source code React + TypeScript
├── .gitignore
├── eslint.config.js
└── index.html                        # Entry point frontend
```

---

## ⚙️ Teknologi yang Digunakan

| Komponen | Teknologi |
|---|---|
| Mikrokontroler | ESP32 (Smart Farming Board 1.4) |
| Sensor | DHT11 (suhu & kelembaban udara), YL-69 (kelembaban tanah) |
| Cloud Database | Firebase Realtime Database |
| Backend & ML | Python 3.x, scikit-learn, pandas, numpy |
| Model ML | Random Forest Regressor |
| Frontend Dashboard | React + TypeScript + Vite |
| API Cuaca | Open-Meteo API |
| Notebook Analisis | Jupyter Notebook |

---

## 🚀 Cara Menjalankan Aplikasi

### Prasyarat

Pastikan sudah terinstall:
- **Python 3.9+**
- **Node.js 18+** dan **npm**
- **pip** (Python package manager)
- Akun **Firebase** dengan Realtime Database aktif

---

### 1. Clone / Extract Project

```bash
# Jika dari ZIP, extract ke folder pilihan
# Masuk ke folder project
cd SMART-DASHBOARD-CLEAN
```

---

### 2. Setup Backend Python

```bash
# Masuk ke folder backend
cd backend

# Buat virtual environment
python -m venv venv

# Aktifkan virtual environment
# Windows:
venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate

# Install semua dependensi
pip install firebase-admin pandas numpy scikit-learn joblib requests python-dotenv openmeteo-requests requests-cache retry-requests
```

#### Konfigurasi Firebase

1. Buka [Firebase Console](https://console.firebase.google.com)
2. Masuk ke project → **Project Settings → Service Accounts**
3. Klik **Generate new private key** → download file JSON
4. Rename file tersebut menjadi `serviceAccountKey.json`
5. Letakkan di folder `backend/`

---

### 3. Training Model (jika model .pkl belum ada)

```bash
# Pastikan virtual environment aktif
# Pastikan sudah ada data di Firebase atau file JSON

cd backend
python train_and_save_models.py
```

Model akan tersimpan sebagai `rf_model_plot1.pkl` dan `rf_model_plot2.pkl`.

> **Catatan:** Jika file `.pkl` sudah ada di folder, langkah ini bisa dilewati.

---

### 4. Menjalankan Backend Services

Buka **2 terminal terpisah** dan jalankan:

**Terminal 1 — Scheduler Prediksi Real-Time:**
```bash
cd backend
venv\Scripts\activate   # Windows
python realtime_prediction_scheduler.py
```

Output yang diharapkan:
```
[INFO] Firebase Admin SDK initialized successfully.
[INFO] ML Prediction Engine started. Cycle interval: 300s (5 minutes).
[INFO] Step 01 | 08:15 | P1=72.34% P2=68.21%
...
[INFO] Prediction Cycle complete. P1 min=65.55% | P2 min=64.51%
```

**Terminal 2 — Scheduler Otomasi Irigasi & Lampu:**
```bash
cd backend
venv\Scripts\activate   # Windows
python automation_scheduler.py
```

Output yang diharapkan:
```
[INFO] Automation Scheduler started.
[INFO] Checking irrigation conditions...
[INFO] Weather API: Cloudy duration = 2 hours. Lamp OFF.
```

---

### 5. Menjalankan Frontend Dashboard (AgriSense v1.8)

```bash
# Kembali ke folder root project
cd ..

# Install dependensi Node.js (hanya pertama kali)
npm install

# Jalankan development server
npm run dev
```

Buka browser dan akses:
```
http://localhost:5173
```

Login dengan kredensial demo:
```
Username : admin
Password : admin123
```

---

### 6. Menjalankan Pengujian Aktuator (Opsional)

```bash
cd backend

# Test pompa air
python test_pump.py

# Test lampu LED
python code_pengujian_lampu.py

# Test semua skenario pompa
python code_pengujian_pompa.py
```

---

## 📊 Menjalankan Analisis Data (Jupyter Notebook)

```bash
# Install Jupyter jika belum ada
pip install jupyter

# Jalankan notebook
cd backend
jupyter notebook Data_Preprocessing_Analysis.ipynb
```

Notebook mencakup:
- Eksplorasi data sensor
- Feature engineering (lag features + hour_sin)
- Perbandingan 4 algoritma ML (Random Forest, XGBoost, Prophet, LSTM)
- Visualisasi hasil prediksi vs aktual

---

## 🔧 Evaluasi Model

```bash
cd backend
python evaluate_models.py
```

Output akan menampilkan perbandingan RMSE dan MAE keempat algoritma untuk Plot 1 dan Plot 2.

---

## 📋 Konfigurasi Threshold Sistem

Threshold dapat dikonfigurasi langsung di Firebase Realtime Database pada node `/settings`:

| Parameter | Nilai Default | Keterangan |
|---|---|---|
| `threshold_emergency` | 40% | Pompa ON darurat kapan saja |
| `threshold_normal` | 45% | Pompa ON pada jadwal penyiraman |
| `morning_start` | 06:00 | Awal jendela penyiraman pagi |
| `morning_end` | 09:00 | Akhir jendela penyiraman pagi |
| `evening_start` | 16:00 | Awal jendela penyiraman sore |
| `evening_end` | 19:00 | Akhir jendela penyiraman sore |
| `lamp_start` | 18:30 | Awal jadwal lampu malam |
| `lamp_end` | 21:30 | Akhir jadwal lampu malam |
| `cloudy_threshold` | 3 jam | Minimum durasi mendung untuk nyalakan lampu |

---

## ⚠️ Catatan Penting

- **Jangan upload `serviceAccountKey.json` ke GitHub** — file ini bersifat rahasia
- File `.pkl` model sudah terlatih dan siap pakai — tidak perlu training ulang
- Pastikan koneksi internet aktif karena sistem membutuhkan Firebase dan Open-Meteo API
- ESP32 harus terhubung ke WiFi yang sama dan dikonfigurasi dengan URL Firebase yang benar
- Jalankan `realtime_prediction_scheduler.py` dan `automation_scheduler.py` secara bersamaan agar sistem berjalan penuh

---

## 📈 Hasil Evaluasi Model

| Model | RMSE Plot 1 | RMSE Plot 2 | Status |
|---|---|---|---|
| **Random Forest** | **±14.09%** | **±14.20%** | ✅ Terbaik |
| XGBoost | ±14.18% | ±14.54% | |
| Prophet | ±14.16% | ±14.40% | |
| LSTM | ±14.30% | ±14.60% | |

**Validasi Lapangan (108 record, 29–30 Juni 2026):**
- RMSE Plot 1: ±14.23% ✅ Konsisten
- RMSE Plot 2: ±11.04% ✅ Lebih baik dari test set

---

## 👤 Tentang Project

**Judul:** Sistem Pemantauan Pertanian Berbasis IoT dengan Analisis Data dan Visualisasi Berbasis Web

**Penulis:** Taslim (NRP 3322600022)

**Program Studi:** Sains Data Terapan — Politeknik Elektronika Negeri Surabaya (PENS)

**Pembimbing:**
- Prof. M. Udin Harun Al Rasyid, S.Kom., Ph.D.
- Dr. Tita Karlita, S.Kom., M.Kom.

**Research Group:** Mobile Sensing and Edge Computing Technology (MSECT) PENS

**Tahun:** 2026

---

## 📄 Lisensi

Project ini dikembangkan untuk keperluan akademis. Penggunaan kode dan hasil penelitian harap mencantumkan atribusi yang sesuai.
