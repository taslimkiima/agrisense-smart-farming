import pandas as pd
import numpy as np
from datetime import datetime, timedelta
from sklearn.ensemble import RandomForestRegressor # Model Pilihan
from sklearn.model_selection import train_test_split
import firebase_admin
from firebase_admin import credentials, db

# --- 1. KONFIGURASI FIREBASE ADMIN ---
SERVICE_ACCOUNT_PATH = "serviceAccountKey.json" 
DATABASE_URL = "https://smart-farming-c51-default-rtdb.firebaseio.com/"

try:
    firebase_admin.get_app()
except ValueError:
    try:
        cred = credentials.Certificate(SERVICE_ACCOUNT_PATH)
        firebase_admin.initialize_app(cred, {'databaseURL': DATABASE_URL})
        print("Firebase Admin SDK berhasil diinisialisasi.")
    except Exception as e:
        print(f"FATAL ERROR INISIALISASI: {e}")
        exit()

# --- 2. FUNGSI AKUISISI DATA DARI FIREBASE (DENGAN FEATURE ENGINEERING LANJUTAN) ---

def load_data_from_firebase():
    """Mengambil data historis, membersihkan, dan membuat fitur Lanjutan."""
    print("\nMengambil data historis dari Firebase...")
    try:
        ref_data = db.reference('data')
        raw_data = ref_data.get()
        
        if not raw_data or len(raw_data) <= 1:
            print("ERROR: Data array /data kosong.")
            return pd.DataFrame()

        df = pd.DataFrame([d for d in raw_data if d is not None])
        df['timestamp'] = pd.to_datetime(df['date'] + ' ' + df['time'], format='%d %B %Y %H:%M')
        df = df.set_index('timestamp')
        
        # --- FEATURE ENGINEERING LANJUTAN (Menggunakan lag 1, 8, dan 16) ---
        df['plot1_prev_1'] = df['plot1'].shift(1)
        df['plot2_prev_1'] = df['plot2'].shift(1) 
        
        df['plot1_prev_8'] = df['plot1'].shift(8)   # 2 jam lalu
        df['plot2_prev_8'] = df['plot2'].shift(8)
        
        df['plot1_prev_16'] = df['plot1'].shift(16) # 4 jam lalu
        df['plot2_prev_16'] = df['plot2'].shift(16)
        
        # Fitur siklus harian
        df['hour_sin'] = np.sin(2 * np.pi * df.index.hour / 24)
        
        df = df.dropna()
        
        print(f"Data bersih dan ter-engineer. Baris yang digunakan: {len(df)}")
        return df
    except Exception as e:
        print(f"FATAL ERROR saat memproses data: {e}")
        return pd.DataFrame()


# --- 3. PELATIHAN MODEL RANDOM FOREST (Model Pilihan) ---

def train_rf_model(df, target_column):
    """Melatih model Random Forest dengan seluruh data yang telah di-engineer."""
    
    if target_column == 'plot1':
        features = df[['temperature', 'humidity', 'plot1_prev_1', 'plot1_prev_8', 'plot1_prev_16', 'hour_sin']]
    elif target_column == 'plot2':
        features = df[['temperature', 'humidity', 'plot2_prev_1', 'plot2_prev_8', 'plot2_prev_16', 'hour_sin']]
    else:
        raise ValueError("Kolom target harus 'plot1' atau 'plot2'")

    target = df[target_column]
    
    # Latih model Random Forest dengan SELURUH data historis
    model = RandomForestRegressor(n_estimators=100, max_depth=10, random_state=42)
    model.fit(features, target) 
    
    print(f"✅ Model Random Forest untuk {target_column} berhasil dilatih.")
    return model

# --- 4. PREDIKSI DAN UPLOAD KE FIREBASE ---

def generate_and_upload_predictions(model_p1, model_p2, df):
    """Menghasilkan prediksi 4 jam ke depan dan mengunggahnya ke Firebase."""
    
    print("\nMenghitung prediksi 4 jam ke depan...")
    
    latest_entry = df.iloc[-1]
    future_steps = 16 # 16 langkah x 15 menit = 4 jam
    prediction_list_1 = []
    prediction_list_2 = []
    
    current_time = latest_entry.name 
    # Inisialisasi nilai 'prev' untuk prediksi loop pertama
    current_plot1_prev_1 = latest_entry['plot1'] 
    current_plot2_prev_1 = latest_entry['plot2']
    
    # Ambil nilai lag yang diperlukan untuk memulai prediksi
    current_plot1_prev_8 = latest_entry['plot1_prev_8']
    current_plot1_prev_16 = latest_entry['plot1_prev_16']
    current_plot2_prev_8 = latest_entry['plot2_prev_8']
    current_plot2_prev_16 = latest_entry['plot2_prev_16']

    # Loop Prediksi Jangka Pendek
    for i in range(1, future_steps + 1):
        current_time += timedelta(minutes=15)
        
        # Simulasi/Asumsi Cuaca Masa Depan
        sim_temp = latest_entry['temperature'] + np.random.uniform(-0.5, 0.5) 
        sim_humidity = latest_entry['humidity'] + np.random.uniform(-1, 1)
        sim_hour_sin = np.sin(2 * np.pi * current_time.hour / 24)
        
        # --- 4.1 Input Model 1 (Plot 1) ---
        future_features_1 = pd.DataFrame({
            'temperature': [sim_temp], 'humidity': [sim_humidity],
            'plot1_prev_1': [current_plot1_prev_1], 
            'plot1_prev_8': [current_plot1_prev_8], 
            'plot1_prev_16': [current_plot1_prev_16], 
            'hour_sin': [sim_hour_sin]
        })
        predicted_plot1 = model_p1.predict(future_features_1)[0]
        predicted_plot1 = max(40, min(95, predicted_plot1))
        
        # --- 4.2 Input Model 2 (Plot 2) ---
        future_features_2 = pd.DataFrame({
            'temperature': [sim_temp], 'humidity': [sim_humidity],
            'plot2_prev_1': [current_plot2_prev_1], 
            'plot2_prev_8': [current_plot2_prev_8], 
            'plot2_prev_16': [current_plot2_prev_16], 
            'hour_sin': [sim_hour_sin]
        })
        predicted_plot2 = model_p2.predict(future_features_2)[0]
        predicted_plot2 = max(40, min(95, predicted_plot2))

        # Simpan Hasil
        formatted_time = current_time.strftime('%H:%M')
        prediction_list_1.append({'time': formatted_time, 'value': round(predicted_plot1, 1)})
        prediction_list_2.append({'time': formatted_time, 'value': round(predicted_plot2, 1)})
        
        # --- UPDATE LAG VALUES UNTUK ITERASI BERIKUTNYA (Kunci Utama) ---
        # Geser nilai lag 1 ke belakang
        current_plot1_prev_16 = current_plot1_prev_16 # Nilai 16 tetap sama sampai 16 langkah
        current_plot1_prev_8 = current_plot1_prev_8 # Nilai 8 tetap sama sampai 8 langkah
        current_plot1_prev_1 = predicted_plot1 # Nilai 15 menit berikutnya adalah prediksi saat ini
        
        current_plot2_prev_16 = current_plot2_prev_16
        current_plot2_prev_8 = current_plot2_prev_8
        current_plot2_prev_1 = predicted_plot2
    
    # --- Upload Hasil Prediksi ke Firebase ---
    db.reference('predictions/plot1').set(prediction_list_1)
    db.reference('predictions/plot2').set(prediction_list_2)
    
    print("\n✅ Prediksi Plot 1 dan Plot 2 (4 jam ke depan) berhasil diunggah ke Firebase di path /predictions.")

# --- EKSEKUSI UTAMA ---
if __name__ == "__main__":
    df = load_data_from_firebase()
    
    if not df.empty:
        # 1. Latih model Random Forest untuk Plot 1
        model_p1 = train_rf_model(df, 'plot1')
        
        # 2. Latih model Random Forest untuk Plot 2
        model_p2 = train_rf_model(df, 'plot2')
        
        # 3. Jalankan prediksi dan upload
        generate_and_upload_predictions(model_p1, model_p2, df)
        print("Proses Deployment Selesai.")
    else:
        print("Penghentian proses. Data historis tidak ditemukan atau kosong.")