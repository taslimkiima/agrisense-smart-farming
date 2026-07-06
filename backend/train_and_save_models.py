import pandas as pd
import numpy as np
import firebase_admin
from firebase_admin import credentials, db
from sklearn.ensemble import RandomForestRegressor
import joblib # Digunakan untuk menyimpan model (.pkl)
import json
import os
from datetime import datetime, timedelta

# --- KONFIGURASI ---
SERVICE_ACCOUNT_PATH = "serviceAccountKey.json" 
DATABASE_URL = "https://smart-farming-c51-default-rtdb.firebaseio.com/"
LOCAL_DATA_FILE = "converted_smart_farming_data.json"
MODEL_P1_FILE = "rf_model_plot1.pkl"
MODEL_P2_FILE = "rf_model_plot2.pkl"

# --- 1. INISIALISASI FIREBASE ---
try:
    firebase_admin.get_app()
except ValueError:
    try:
        cred = credentials.Certificate(SERVICE_ACCOUNT_PATH)
        firebase_admin.initialize_app(cred, {'databaseURL': DATABASE_URL})
    except Exception as e:
        print(f"FATAL ERROR INISIALISASI FIREBASE: {e}")
        exit()


# --- 2. FUNGSI MUAT & SINKRONISASI DATA (Perlu untuk memastikan data pelatihan terbaru) ---

def get_last_timestamp_from_local(data_list):
    """Mencari timestamp data terbaru di SELURUH list data lokal."""
    if not data_list:
        return None
    
    latest_dt = None
    
    for record in data_list:
        dt_str = f"{record.get('date')} {record.get('time')}"
        try:
            current_dt = datetime.strptime(dt_str, '%d %B %Y %H:%M') 
            if latest_dt is None or current_dt > latest_dt: 
                latest_dt = current_dt
        except Exception: 
            continue
            
    return latest_dt + timedelta(seconds=1) if latest_dt else None

def fetch_new_data_from_firebase(last_local_dt):
    """Mengambil data HANYA dari node 'data' di Firebase dan memfilternya."""
    LIMIT_COUNT = 5000 
    print(f"\n--- Memeriksa data baru di Firebase NODE 'data' (Limit {LIMIT_COUNT} record) ---")
    try:
        # Menunjuk langsung ke node 'data'
        ref = db.reference('data') 
        raw_data = ref.order_by_key().limit_to_last(LIMIT_COUNT).get() 
        
        if not raw_data:
            return []

        new_records = []
        
        # Ekstraksi Values dari Raw Data (mengatasi Array Sparse)
        if isinstance(raw_data, dict):
            values_to_process = raw_data.values()
        elif isinstance(raw_data, list):
            values_to_process = [r for r in raw_data if r is not None]
        else:
            return []

        required_minimal_fields = ['date', 'time']

        for record in values_to_process:
            if not isinstance(record, dict) or not record: continue 
            
            if all(field in record for field in required_minimal_fields):
                dt_str = f"{record.get('date')} {record.get('time')}"
                
                try:
                    record_dt = datetime.strptime(dt_str, '%d %B %Y %H:%M')
                except ValueError:
                    continue

                if last_local_dt is None or record_dt > last_local_dt:
                    record_copy = record.copy()
                    if 'id' in record_copy: del record_copy['id'] 
                    new_records.append(record_copy)
        
        print(f"Ditemukan {len(new_records)} data baru dari Firebase.")
        return new_records
    
    except Exception as e:
        print(f"FATAL ERROR saat mengambil data baru dari Firebase: {e}")
        return []

def load_or_sync_data():
    """Memuat data lokal, menggabungkannya dengan data baru dari Firebase, menyimpan, dan mengembalikan DataFrame."""
    
    local_data = []
    
    # 1. Muat data yang sudah ada
    if os.path.exists(LOCAL_DATA_FILE):
        with open(LOCAL_DATA_FILE, 'r') as f:
            try:
                local_data = json.load(f)
                if isinstance(local_data, dict): local_data = list(local_data.values())
            except Exception as e:
                print(f"WARNING: File JSON lokal rusak. Memulai dari awal. Error: {e}")
                local_data = []
            
    last_local_dt = get_last_timestamp_from_local(local_data)
    
    # 2. Ambil data baru dan Sinkronisasi
    new_data = fetch_new_data_from_firebase(last_local_dt)

    df = pd.DataFrame(local_data)
    
    if new_data:
        df_new = pd.DataFrame(new_data)
        df = pd.concat([df, df_new], ignore_index=True)
        
        # Hapus duplikasi & Urutkan
        df['dt_key'] = df['date'] + ' ' + df['time'] + df['plot1'].astype(str) + df['plot2'].astype(str)
        df = df.drop_duplicates(subset=['dt_key']).drop(columns=['dt_key'])
        df['timestamp_temp'] = pd.to_datetime(df['date'] + ' ' + df['time'], format='%d %B %Y %H:%M', errors='coerce')
        df = df.sort_values('timestamp_temp').drop(columns=['timestamp_temp'])
        
        # Simpan kembali ke JSON (List format)
        updated_data_list = df.to_dict('records')
        with open(LOCAL_DATA_FILE, 'w') as f:
            json.dump(updated_data_list, f, indent=4)
            
        print(f"File {LOCAL_DATA_FILE} berhasil diperbarui dengan total {len(df)} record.")
    elif not df.empty:
        print(f"File {LOCAL_DATA_FILE} sudah up-to-date. Menggunakan {len(df)} record.")
    else:
        print("ERROR: Tidak ada data yang tersedia.")
        return pd.DataFrame()
        
    # 3. Feature Engineering
    numeric_cols = ['temperature', 'humidity', 'plot1', 'plot2']
    for col in numeric_cols:
         # Isi kolom yang mungkin hilang dengan NaN dan konversi ke numerik
        if col not in df.columns: df[col] = np.nan
        df[col] = pd.to_numeric(df[col], errors='coerce') 
    
    df['timestamp'] = pd.to_datetime(df['date'] + ' ' + df['time'], format='%d %B %Y %H:%M', errors='coerce')
    df = df.set_index('timestamp').sort_index()
    df = df.drop(columns=['date', 'time'], errors='ignore') 
        
    # --- LAG FEATURES (Wajib sama dengan scheduler) ---
    df['plot1_prev_1'] = df['plot1'].shift(1)
    df['plot2_prev_1'] = df['plot2'].shift(1) 
    df['plot1_prev_8'] = df['plot1'].shift(8)
    df['plot2_prev_8'] = df['plot2'].shift(8)
    df['plot1_prev_16'] = df['plot1'].shift(16)
    df['plot2_prev_16'] = df['plot2'].shift(16)
    df['hour_sin'] = np.sin(2 * np.pi * df.index.hour / 24)
    
    df = df.dropna()
    print(f"Data bersih dan ter-engineer siap untuk pelatihan. Baris yang digunakan: {len(df)}")
    return df

# --- 3. FUNGSI PELATIHAN DAN PENYIMPANAN MODEL ---

def train_and_save_rf(df, target_column, model_path):
    """Melatih model Random Forest pada seluruh data dan menyimpannya."""
    print(f"\n--- Memulai Pelatihan Random Forest untuk {target_column.upper()} ---")

    # Fitur yang digunakan (HARUS SAMA PERSIS dengan scheduler)
    if target_column == 'plot1':
        features = df[['temperature', 'humidity', 'plot1_prev_1', 'plot1_prev_8', 'plot1_prev_16', 'hour_sin', 'plot2']]
    else:
        features = df[['temperature', 'humidity', 'plot2_prev_1', 'plot2_prev_8', 'plot2_prev_16', 'hour_sin', 'plot1']]
    
    # Inisialisasi dan Latih model
    rf_model = RandomForestRegressor(n_estimators=100, max_depth=10, random_state=42, n_jobs=-1)
    rf_model.fit(features, df[target_column])
    
    # Simpan model menggunakan joblib
    joblib.dump(rf_model, model_path)
    print(f"SUCCESS: Model {target_column.upper()} disimpan ke {model_path}")
    
    return rf_model

# --- EKSEKUSI UTAMA PELATIHAN ---
if __name__ == "__main__":
    # Muat dan sinkronisasi data terbaru
    df_clean = load_or_sync_data() 
    
    if not df_clean.empty:
        # Latih dan simpan model Plot 1
        train_and_save_rf(df_clean, 'plot1', MODEL_P1_FILE)
        
        # Latih dan simpan model Plot 2
        train_and_save_rf(df_clean, 'plot2', MODEL_P2_FILE)
        
        print("\nPROSES PELATIHAN DAN PENYIMPANAN MODEL SELESAI. Model siap untuk deployment.")
    else:
        print("Penghentian proses pelatihan karena data kosong.")