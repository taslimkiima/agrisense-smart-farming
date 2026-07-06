import firebase_admin
from firebase_admin import credentials, db
import json
from datetime import datetime
import os
import pandas as pd
import traceback

# --- 1. KONFIGURASI FIREBASE ---
SERVICE_ACCOUNT_PATH = "serviceAccountKey.json" 
DATABASE_URL = "https://smart-farming-c51-default-rtdb.firebaseio.com/"
OUTPUT_FILE = "data_terbaru.json"

try:
    firebase_admin.get_app()
except ValueError:
    try:
        cred = credentials.Certificate(SERVICE_ACCOUNT_PATH)
        firebase_admin.initialize_app(cred, {'databaseURL': DATABASE_URL})
    except Exception as e:
        print(f"FATAL ERROR INISIALISASI FIREBASE: {e}")
        exit()

# --- 2. FUNGSI PENGAMBILAN DAN PENYIMPANAN DATA FINAL ---

def fetch_and_save_data_final():
    """Mengambil data HANYA dari node 'data' di Firebase."""
    
    LIMIT_COUNT = 5000 
    print(f"--- Memulai Pengambilan Data dari Firebase NODE 'data' (Limit {LIMIT_COUNT} record) ---")
    
    try:
        # PERBAIKAN KRITIS: Menunjuk langsung ke node 'data'
        ref = db.reference('data') 
        raw_data = ref.order_by_key().limit_to_last(LIMIT_COUNT).get() 
        
        if not raw_data:
            print("ERROR: Data kosong dari node 'data'.")
            return

        data_list = []
        invalid_count = 0
        
        # --- Ekstraksi Values dari Raw Data ---
        # Karena kita sudah menunjuk ke 'data', raw_data seharusnya adalah Dict of Records atau Array Sparse.
        if isinstance(raw_data, dict):
            values_to_process = raw_data.values()
        elif isinstance(raw_data, list):
            values_to_process = [r for r in raw_data if r is not None]
        else:
            print(f"ERROR: Tipe data Firebase tidak terduga: {type(raw_data)}")
            return
            
        print(f"DEBUG: Ditemukan {len(values_to_process)} item non-None untuk diproses.")

        # Field yang wajib ada untuk diolah
        required_minimal_fields = ['date', 'time']
        
        for record in values_to_process:
            
            if not isinstance(record, dict) or not record:
                invalid_count += 1
                continue 

            # --- FILTER SEDERHANA HANYA BERDASARKAN DATE DAN TIME ---
            if all(field in record for field in required_minimal_fields):
                
                record_copy = record.copy()
                if 'id' in record_copy:
                    del record_copy['id']
                
                data_list.append(record_copy)
                
            else:
                invalid_count += 1
                if invalid_count <= 4:
                     print(f"DEBUG FAIL: Record gagal filter minimal. Keys yang ada: {list(record.keys())}")
        
        print(f"Total {len(data_list)} record valid berhasil diambil dan disiapkan.")
        
        if not data_list:
            print("ERROR: Tidak ada data valid yang tersisa setelah filtering.")
            return
            
        # --- PENYIMPANAN KE FILE JSON ---
        
        df = pd.DataFrame(data_list)
        df['timestamp_temp'] = pd.to_datetime(df['date'] + ' ' + df['time'], format='%d %B %Y %H:%M', errors='coerce')
        df = df.sort_values('timestamp_temp').drop(columns=['timestamp_temp']).dropna(subset=['date', 'time']) 

        data_to_save = df.to_dict('records') 
        
        with open(OUTPUT_FILE, 'w') as f:
            json.dump(data_to_save, f, indent=4)
            
        print(f"\nSUCCESS: Data berhasil disimpan ke file: {OUTPUT_FILE}")
        print(f"Waktu data TERBARU yang tersimpan: {df.iloc[-1]['date']} {df.iloc[-1]['time']}")
        
    except Exception as e:
        print(f"FATAL ERROR saat memproses data: {e}")
        traceback.print_exc()

# --- 3. EKSEKUSI UTAMA ---
if __name__ == "__main__":
    fetch_and_save_data_final()