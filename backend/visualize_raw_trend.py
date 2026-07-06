import pandas as pd
import json
import os
import matplotlib.pyplot as plt
from datetime import datetime

# --- KONFIGURASI JALUR ---
LOCAL_DATA_FILE = "converted_smart_farming_data.json"
FIREBASE_DATE_FORMAT = '%d %B %Y %H:%M'
NUM_DAYS_FOR_PLOT = 7 # Jumlah hari terakhir yang divisualisasikan

def load_raw_data(file_path):
    """
    Memuat dan membersihkan data mentah, tanpa Feature Engineering.
    """
    if not os.path.exists(file_path): 
        print(f"ERROR: File data lokal '{file_path}' tidak ditemukan.")
        return pd.DataFrame()
    try:
        with open(file_path, 'r') as f:
            raw_data = json.load(f)
            if isinstance(raw_data, dict): raw_data = list(raw_data.values()) 
        df = pd.DataFrame(raw_data)
        
        numeric_cols = ['temperature', 'humidity', 'plot1', 'plot2']
        for col in numeric_cols: df[col] = pd.to_numeric(df[col], errors='coerce') 
        df['timestamp'] = pd.to_datetime(df['date'] + ' ' + df['time'], format=FIREBASE_DATE_FORMAT, errors='coerce')
        
        df_clean = df.dropna(subset=numeric_cols + ['timestamp'])
        df_clean = df_clean.set_index('timestamp').sort_index() 
        
        return df_clean
    except Exception as e:
        print(f"ERROR: Terjadi kesalahan saat memuat data: {e}")
        return pd.DataFrame()

if __name__ == "__main__":
    df_raw = load_raw_data(LOCAL_DATA_FILE)
    
    if df_raw.empty:
        print("Gagal memuat data atau data kosong.")
        exit()
        
    # Filter data hanya untuk beberapa hari terakhir
    end_time = df_raw.index.max()
    start_time = end_time - pd.Timedelta(days=NUM_DAYS_FOR_PLOT)
    plot_df = df_raw[(df_raw.index >= start_time) & (df_raw.index <= end_time)].copy()
    
    if plot_df.empty:
        print("Data terlalu sedikit untuk visualisasi tren.")
        exit()
        
    print(f"Membuat 3 grafik tren terpisah untuk {NUM_DAYS_FOR_PLOT} hari terakhir...")
    
    # --- 1. GRAFIK KELEMBABAN TANAH (PLOT 1 & 2) ---
    plt.figure(figsize=(16, 6))
    plt.plot(plot_df.index, plot_df['plot1'], label='Kelembaban Tanah Plot 1 (%)', color='green', linewidth=2)
    plt.plot(plot_df.index, plot_df['plot2'], label='Kelembaban Tanah Plot 2 (%)', color='darkgreen', linestyle='--', linewidth=1.5)
    plt.title(f'Tren Kelembaban Tanah ({NUM_DAYS_FOR_PLOT} Hari)')
    plt.xlabel('Tanggal dan Waktu')
    plt.ylabel('Kelembaban (%)')
    plt.legend()
    plt.grid(True, linestyle='--', alpha=0.7)
    plt.xticks(rotation=45)
    plt.tight_layout()
    plt.savefig('tren_kelembaban_tanah.png')
    print("SUCCESS: Grafik 'tren_kelembaban_tanah.png' disimpan.")
    plt.show()
    # 

    # --- 2. GRAFIK SUHU UDARA ---
    plt.figure(figsize=(16, 6))
    plt.plot(plot_df.index, plot_df['temperature'], label='Suhu Udara (°C)', color='red', linewidth=1.5)
    plt.title(f'Tren Suhu Udara ({NUM_DAYS_FOR_PLOT} Hari)')
    plt.xlabel('Tanggal dan Waktu')
    plt.ylabel('Suhu (°C)')
    plt.legend()
    plt.grid(True, linestyle='--', alpha=0.7)
    plt.xticks(rotation=45)
    plt.tight_layout()
    plt.savefig('tren_suhu_udara.png')
    print("SUCCESS: Grafik 'tren_suhu_udara.png' disimpan.")
    plt.show()

    # --- 3. GRAFIK KELEMBABAN UDARA ---
    plt.figure(figsize=(16, 6))
    plt.plot(plot_df.index, plot_df['humidity'], label='Kelembaban Udara (%)', color='blue', linewidth=1.5)
    plt.title(f'Tren Kelembaban Udara ({NUM_DAYS_FOR_PLOT} Hari)')
    plt.xlabel('Tanggal dan Waktu')
    plt.ylabel('Kelembaban (%)')
    plt.legend()
    plt.grid(True, linestyle='--', alpha=0.7)
    plt.xticks(rotation=45)
    plt.tight_layout()
    plt.savefig('tren_kelembaban_udara.png')
    print("SUCCESS: Grafik 'tren_kelembaban_udara.png' disimpan.")
    plt.show()