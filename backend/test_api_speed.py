import requests
import time
from datetime import datetime

WEATHER_API_URL = "https://api.open-meteo.com/v1/forecast?latitude=-7.2692&longitude=112.7631&current=weather_code,cloud_cover&hourly=cloud_cover&timezone=Asia%2FBangkok&forecast_days=1"

print(f"[{datetime.now().strftime('%H:%M:%S')}] Memulai pengujian respons Open-Meteo API...")

try:
    # Catat waktu awal sebelum menembak server
    start_time = time.time()
    
    # Tembak API
    response = requests.get(WEATHER_API_URL, timeout=30)
    
    # Catat waktu akhir setelah data diterima utuh
    end_time = time.time()
    
    # Hitung durasi total
    duration = end_time - start_time
    
    if response.status_code == 200:
        data = response.json()
        print("\n==================================================")
        print("✅ PENGUJIAN SUKSES / BERHASIL CONNECT!")
        print("==================================================")
        print(f"⏱️  Durasi Respons Rata-rata : {duration:.2f} detik")
        print(f"☁️  Tutupan Awan Saat Ini     : {data['current']['cloud_cover']}%")
        print(f"📝 HTTP Status Code          : {response.status_code}")
        print("==================================================")
        
        if duration > 15:
            print("⚠️ Analisis: Waktu respons di atas 15 detik. Internet kamu atau rute server memang sedang sangat lambat.")
        else:
            print("🚀 Analisis: Waktu respons normal. Jika di script utama timeout, kemungkinan ada benturan rute port.")
    else:
        print(f"❌ Server merespons tetapi mengembalikan error status: {response.status_code}")

except requests.exceptions.Timeout:
    print("\n❌ GAGAL: Koneksi putus total karena Timeout melewati batas maksimal 30 detik!")
except Exception as e:
    print(f"\n❌ GAGAL: Terjadi error jaringan lokal: {e}")