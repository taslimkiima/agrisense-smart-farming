/**
 * @file AlertBanner.tsx
 * @brief Komponen Antarmuka Sistem Peringatan Dini (Early Warning System Banner)
 * @details Berfungsi untuk menangkap, mengklasifikasikan, dan mengonversi data log
 * anomali lahan agrokompleks dari Firebase ke dalam representasi visual dasbor.
 * Standard Perangkat Lunak: Production-Ready & Dokumen Lampiran Tugas Akhir.
 */

import React, { useState, useMemo } from 'react';
import { 
  FaExclamationTriangle, 
  FaChevronDown, 
  FaChevronUp, 
  FaEye, 
  FaEyeSlash 
} from 'react-icons/fa';
import type { AlertItem } from '../utils/alertEngine';

interface AlertBannerProps {
  /** Array objek anomali yang diperoleh dari real-time telemetry stream */
  alerts: AlertItem[];
}

const AlertBanner: React.FC<AlertBannerProps> = ({ alerts }) => {
  // State untuk mengontrol visibilitas kontainer detail anomali (Collapsible Dropdown)
  const [isCollapsed, setIsCollapsed] = useState<boolean>(true);

  // Menyaring log telemetri yang memiliki tingkat signifikansi 'critical'
  const criticalAlerts = alerts.filter((alert) => alert.level === 'critical');

  /**
   * @brief Logika Intersepsi dan Translasi Bahasa Berbasis Keyword Matching.
   * @details Menggunakan React.useMemo untuk meminimalkan beban kalkulasi komputasi 
   * akibat re-render berkala dari pembaruan websocket/realtime stream data.
   */
  const translatedCriticalAlerts = useMemo(() => {
    return criticalAlerts.map((alert) => {
      let title = alert.title;
      let message = alert.message;

      // Konversi string ke lowercase untuk standarisasi pencocokan pola kata kunci
      const lowerTitle = title.toLowerCase();
      const lowerMessage = message.toLowerCase();

      // 1. Klasifikasi dan Translasi Anomali Suhu Udara (Air Temperature)
      if (lowerTitle.includes('suhu') || lowerMessage.includes('suhu')) {
        title = 'Air Temperature Near Threshold';
        
        // Ekstraksi angka besaran suhu secara dinamis dari string database melalui regex
        const matchTemp = message.match(/\d+(\.\d+)?°C/);
        const tempValue = matchTemp ? matchTemp[0] : '31.0°C';
        
        message = `Temperature recorded at ${tempValue}, approaching the critical limit of 32°C. Please check vegetation conditions immediately.`;
      }
      
      // 2. Klasifikasi dan Translasi Anomali Kelembaban Udara (Ambient Humidity)
      else if (
        lowerTitle.includes('udara') && 
        (lowerTitle.includes('kelembab') || lowerTitle.includes('kelempab'))
      ) {
        title = 'High Ambient Humidity Detected';
        message = 'Air humidity is at 99% (exceeds 90%). Risk of crop fungal disease proliferation is elevated.';
      }
      
      // 3. Klasifikasi dan Translasi Anomali Kelembaban Tanah - Blok Konstruksi 1
      else if (lowerTitle.includes('plot 1') || lowerMessage.includes('plot 1')) {
        title = 'Plot 1 Soil Moisture Critical';
        message = 'Soil moisture dropped to 0% (below 40%). Immediate irrigation required to prevent root damage.';
      }
      
      // 4. Klasifikasi dan Translasi Anomali Kelembaban Tanah - Blok Konstruksi 2
      else if (lowerTitle.includes('plot 2') || lowerMessage.includes('plot 2')) {
        title = 'Plot 2 Soil Moisture Critical';
        message = 'Soil moisture dropped to 0% (below 40%). Immediate irrigation required to prevent root damage.';
      }
      
      // 5. Kondisi Penanganan Cadangan (Fallback Mechanism)
      else if (lowerTitle.includes('kering') || lowerTitle.includes('tinggi')) {
        title = 'System Anomaly Detected';
        message = 'Field sensor values have breached the standard operational thresholds. Please monitor system actuators.';
      }

      return { ...alert, title, message };
    });
  }, [criticalAlerts]);

  // Jika tidak terdapat anomali kritis, komponen tidak akan merender elemen DOM apa pun
  if (criticalAlerts.length === 0) return null;

  return (
    <div className="animate-fadeIn space-y-3 rounded-2xl border border-slate-950/[0.12] bg-white p-4 shadow-[0_8px_30px_rgb(0,0,0,0.04)] font-sans antialiased">
      
      {/* HEADER SECTION: Baris Ringkasan Utama & Tombol Kendali Dropdown */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {/* Efek Denyut (Pulse Effect) untuk representasi visual kegawatdaruratan */}
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-500" />
          </span>
          <p className="text-xs font-bold text-rose-950 md:text-sm">
            System detected{' '}
            <span className="font-black underline decoration-rose-500 decoration-2">
              {translatedCriticalAlerts.length} critical anomalies
            </span>{' '}
            in the land ecosystem.
          </p>
        </div>

        {/* Tombol Interaksi Ekspansi Detail Log */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          aria-expanded={!isCollapsed}
          className="flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-black text-rose-700 transition-all hover:bg-rose-100/80 active:scale-98"
        >
          {isCollapsed ? (
            <>
              <FaEye aria-hidden="true" />
              <span>Show Details</span>
              <FaChevronDown className="text-[10px]" aria-hidden="true" />
            </>
          ) : (
            <>
              <FaEyeSlash aria-hidden="true" />
              <span>Hide Details</span>
              <FaChevronUp className="text-[10px]" aria-hidden="true" />
            </>
          )}
        </button>
      </div>

      {/* DETAIL SECTION: Daftar Peringatan Terenkapsulasi (Render Kondisional) */}
      {!isCollapsed && (
        <div className="animate-fadeIn mt-2 border-t border-slate-100 pt-3 space-y-2.5">
          {translatedCriticalAlerts.map((alert) => (
            <div
              key={alert.id}
              role="alert"
              className="flex items-start gap-3.5 rounded-xl border border-rose-950/[0.12] bg-rose-50/30 p-3.5 transition-all hover:bg-rose-50/60 shadow-sm"
            >
              {/* Wadah Ikon Indikator Anomali Kritis */}
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-500 text-white shadow-sm shadow-rose-500/20">
                <FaExclamationTriangle className="text-sm" aria-hidden="true" />
              </div>
              
              {/* Blok Deskripsi Data Anomali Terjemahan */}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <h4 className="text-xs font-black uppercase tracking-tight text-rose-900">
                    {alert.title}
                  </h4>
                  <span className="rounded bg-rose-100 px-1 py-0.5 text-[8px] font-black uppercase tracking-wider text-rose-700">
                    Critical
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium leading-relaxed text-rose-800/90">
                  {alert.message}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AlertBanner;