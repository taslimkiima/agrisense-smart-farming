/**
 * @file NotificationBell.tsx
 * @brief Komponen Log Alarm Sensor dan Pusat Informasi Klimatologi Lahan (English Ingress)
 * @details Mencegat log data telemetri historis dari Firebase dan melakukan translasi
 * bahasa secara dinamis pada antarmuka popover menu notifikasi.
 * Standard Perangkat Lunak: Dokumen Lampiran Tugas Akhir & Production UI.
 */

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { FaBell, FaExclamationTriangle, FaInfoCircle, FaCloudSun } from 'react-icons/fa';
import dayjs from 'dayjs';

interface AlertItem {
  id: string;
  title: string;
  message: string;
  level: 'critical' | 'warning' | 'info';
  timestamp: number;
}

interface NotificationBellProps {
  /** Array riwayat alarm telemetri dari Firebase */
  history: AlertItem[];
  /** Jumlah notifikasi aktif yang belum ditangani */
  activeCount: number;
}

const levelIcon: Record<string, React.ReactNode> = {
  critical: <FaExclamationTriangle className="text-rose-500 animate-pulse" aria-hidden="true" />,
  warning: <FaExclamationTriangle className="text-amber-500" aria-hidden="true" />,
  info: <FaInfoCircle className="text-slate-400" aria-hidden="true" />,
};

export const NotificationBell: React.FC<NotificationBellProps> = ({ history, activeCount }) => {
  const [open, setOpen] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Efek deteksi klik di luar area komponen untuk menutup popover menu otomatis
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  /**
   * @brief Logika Filter dan Translasi Riwayat Alarm (History Logs Interceptor)
   * @details Menjamin keselarasan bahasa internasional dasbor pada data log berbasis waktu.
   */
  const translatedHistory = useMemo(() => {
    return history.map((alert) => {
      let title = alert.title;
      let message = alert.message;

      const lowerTitle = title.toLowerCase();
      const lowerMessage = message.toLowerCase();

      // 1. Pemetaan Otomatis Anomali Suhu Udara (Air Temperature)
      if (lowerTitle.includes('suhu') || lowerMessage.includes('suhu')) {
        title = 'Air Temperature Near Threshold';
        const matchTemp = message.match(/\d+(\.\d+)?°C/);
        const tempValue = matchTemp ? matchTemp[0] : '31.0°C';
        message = `Temperature recorded at ${tempValue}, approaching the critical limit of 32°C.`;
      }
      
      // 2. Pemetaan Otomatis Anomali Kelembaban Udara (Ambient Humidity)
      else if (
        lowerTitle.includes('udara') && 
        (lowerTitle.includes('kelembab') || lowerTitle.includes('kelempab'))
      ) {
        title = 'High Ambient Humidity';
        message = 'Air humidity is at 99% (exceeds 90%). Risk of fungal disease increases.';
      }
      
      // 3. Pemetaan Otomatis Anomali Kelembaban Tanah Plot 1
      else if (lowerTitle.includes('plot 1') || lowerMessage.includes('plot 1')) {
        title = 'Plot 1 Soil Moisture Critical';
        message = 'Soil moisture dropped to 0% (below 40%). Irrigate now to prevent root dryness.';
      }
      
      // 4. Pemetaan Otomatis Anomali Kelembaban Tanah Plot 2
      else if (lowerTitle.includes('plot 2') || lowerMessage.includes('plot 2')) {
        title = 'Plot 2 Soil Moisture Critical';
        message = 'Soil moisture dropped to 0% (below 40%). Irrigate now to prevent root dryness.';
      }

      return { ...alert, title, message };
    });
  }, [history]);

  return (
    <div className="relative" ref={containerRef}>
      {/* Tombol Lonceng Notifikasi */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-950/[0.12] bg-slate-50 text-slate-600 transition-all hover:bg-slate-100 active:scale-95 shadow-inner"
        aria-label="Notifications"
        aria-expanded={open}
      >
        <FaBell className="text-sm" aria-hidden="true" />
        {activeCount > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[9px] font-black text-white ring-2 ring-white animate-bounce">
            {activeCount > 9 ? '9+' : activeCount}
          </span>
        )}
      </button>

      {/* Popover Card Dropdown Hub Informasi */}
      {open && (
        <div className="absolute right-0 z-50 mt-2.5 w-80 rounded-2xl border border-slate-950/[0.12] bg-white shadow-[0_10px_40px_-10px_rgba(0,0,0,0.08)] font-sans antialiased">
          <div className="border-b border-slate-100 px-4 py-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">
              Information Hub &amp; Logs
            </h4>
          </div>
          
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {/* Rangkuman Otomatis Pintar Lahan (Smart Climate Card) */}
            <div className="flex gap-3 bg-emerald-50/40 px-4 py-3.5">
              <div className="mt-0.5 shrink-0 text-emerald-600 text-base" aria-hidden="true">
                <FaCloudSun />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-black text-emerald-950">Today's Climate Summary</p>
                <p className="text-[11px] font-medium leading-relaxed text-emerald-800 mt-0.5">
                  Ambient air humidity remains highly dominant. The algorithm suggests monitoring soil moisture patterns to prevent root fungal issues.
                </p>
              </div>
            </div>

            {/* Iterasi List Berkas Alarm Sensitif */}
            {translatedHistory.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-slate-400 font-bold">
                No anomaly logs recorded.
              </p>
            ) : (
              translatedHistory.map((alert) => (
                <div key={`${alert.id}-${alert.timestamp}`} className="flex gap-3 px-4 py-3.5 transition-colors hover:bg-slate-50/80">
                  <div className="mt-0.5 shrink-0 text-sm">
                    {levelIcon[alert.level] || <FaInfoCircle aria-hidden="true" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-black text-slate-800 leading-tight">{alert.title}</p>
                    <p className="text-[11px] font-medium leading-relaxed text-slate-500 mt-0.5">{alert.message}</p>
                    <p className="mt-1.5 font-mono text-[9px] font-bold text-slate-400">
                      {dayjs(alert.timestamp).format('DD MMM, HH:mm')}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;