"""
Skrip Uji Coba Hardware (Hardware Test)
---------------------------------------
Skrip ini akan memaksa nilai 'plot1' di Firebase menjadi True selama 10 detik,
lalu mengembalikannya menjadi False. Gunakan ini untuk mengecek apakah 
ESP32 dan Relay/Pompa fisik merespons perintah dari Firebase.
"""

import firebase_admin
from firebase_admin import credentials, db
import time

# --- KONFIGURASI FIREBASE ---
SERVICE_ACCOUNT_PATH = "serviceAccountKey.json"
DATABASE_URL = "https://smart-farming-c51-default-rtdb.firebaseio.com/"

print("Memulai Inisialisasi Firebase...")
try:
    cred = credentials.Certificate(SERVICE_ACCOUNT_PATH)
    firebase_admin.initialize_app(cred, {'databaseURL': DATABASE_URL})
    print("✅ Firebase Berhasil Terhubung!")
except Exception as e:
    print(f"❌ Error koneksi Firebase: {e}")
    exit()

def test_pump():
    print("\n" + "="*40)
    print("   MEMULAI UJI COBA POMPA PLOT 1")
    print("="*40)
    
    control_ref = db.reference('control')
    
    # 1. Nyalakan Pompa secara paksa
    print(">> MENGIRIM PERINTAH ON (True) KE FIREBASE...")
    control_ref.update({'plot1': True, 'state': 'set-apply'})
    
    # Hitung mundur 10 detik agar kamu bisa melihat pompanya menyala
    for i in range(10, 0, -1):
        print(f"Pompa seharusnya menyala... (Sisa waktu: {i} detik)")
        time.sleep(1)
        
    # 2. Matikan Pompa secara paksa
    print("\n>> MENGIRIM PERINTAH OFF (False) KE FIREBASE...")
    control_ref.update({'plot1': False, 'state': 'set-apply'})
    print("✅ Tes Selesai! Pompa seharusnya sudah mati.")

if __name__ == "__main__":
    test_pump()