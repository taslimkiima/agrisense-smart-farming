// src/utils/alertEngine.ts
// Logika terpusat untuk menentukan kondisi kritis berdasarkan ambang batas
// lingkungan tumbuh ideal cabai (lihat Tabel 1.1 buku PA — Bab 2.2.8).

export type AlertLevel = 'critical' | 'warning' | 'info';

export interface AlertItem {
  id: string;
  level: AlertLevel;
  title: string;
  message: string;
  timestamp: number; // epoch ms, untuk urutan riwayat
}

interface SensorSnapshot {
  temperature?: number;
  humidity?: number;
  plot1?: number;
  plot2?: number;
}

// Ambang batas merujuk pada Tabel 1.1: Kondisi Lingkungan Tumbuh Cabai
const THRESHOLDS = {
  tempCriticalHigh: 32,
  tempCriticalLow: 16,
  tempWarningHigh: 30,
  humidityCriticalLow: 50,
  humidityCriticalHigh: 90,
  soilCriticalLow: 40,
  soilCriticalHigh: 85,
  soilWarningLow: 50,
};

/**
 * Mengevaluasi snapshot sensor saat ini dan menghasilkan daftar alert aktif.
 * Dipanggil tiap kali data 'monitoring' berubah dari Firebase.
 */
export function evaluateAlerts(snapshot: SensorSnapshot): AlertItem[] {
  const alerts: AlertItem[] = [];
  const now = Date.now();

  const { temperature, humidity, plot1, plot2 } = snapshot;

  if (typeof temperature === 'number') {
    if (temperature >= THRESHOLDS.tempCriticalHigh) {
      alerts.push({
        id: 'temp-critical-high',
        level: 'critical',
        title: 'Suhu udara terlalu tinggi',
        message: `Suhu tercatat ${temperature.toFixed(1)}°C, di atas batas aman ${THRESHOLDS.tempCriticalHigh}°C. Risiko stres tanaman dan gangguan fotosintesis.`,
        timestamp: now,
      });
    } else if (temperature <= THRESHOLDS.tempCriticalLow) {
      alerts.push({
        id: 'temp-critical-low',
        level: 'critical',
        title: 'Suhu udara terlalu rendah',
        message: `Suhu tercatat ${temperature.toFixed(1)}°C, di bawah batas aman ${THRESHOLDS.tempCriticalLow}°C.`,
        timestamp: now,
      });
    } else if (temperature >= THRESHOLDS.tempWarningHigh) {
      alerts.push({
        id: 'temp-warning-high',
        level: 'warning',
        title: 'Suhu udara mendekati batas atas',
        message: `Suhu tercatat ${temperature.toFixed(1)}°C, mendekati ambang kritis ${THRESHOLDS.tempCriticalHigh}°C.`,
        timestamp: now,
      });
    }
  }

  if (typeof humidity === 'number') {
    if (humidity <= THRESHOLDS.humidityCriticalLow) {
      alerts.push({
        id: 'humidity-critical-low',
        level: 'critical',
        title: 'Kelembaban udara terlalu kering',
        message: `Kelembaban udara ${humidity}%, di bawah ${THRESHOLDS.humidityCriticalLow}%. Transpirasi berlebih berisiko membuat tanaman layu.`,
        timestamp: now,
      });
    } else if (humidity >= THRESHOLDS.humidityCriticalHigh) {
      alerts.push({
        id: 'humidity-critical-high',
        level: 'critical',
        title: 'Kelembaban udara terlalu tinggi',
        message: `Kelembaban udara ${humidity}%, di atas ${THRESHOLDS.humidityCriticalHigh}%. Risiko penyakit jamur meningkat.`,
        timestamp: now,
      });
    }
  }

  const checkSoil = (value: number | undefined, label: string, plotKey: string) => {
    if (typeof value !== 'number') return;
    if (value <= THRESHOLDS.soilCriticalLow) {
      alerts.push({
        id: `soil-critical-low-${plotKey}`,
        level: 'critical',
        title: `${label} terlalu kering`,
        message: `Kelembaban tanah ${value}%, di bawah ${THRESHOLDS.soilCriticalLow}%. Siram sekarang untuk mencegah kekeringan akar.`,
        timestamp: now,
      });
    } else if (value >= THRESHOLDS.soilCriticalHigh) {
      alerts.push({
        id: `soil-critical-high-${plotKey}`,
        level: 'critical',
        title: `${label} tergenang`,
        message: `Kelembaban tanah ${value}%, di atas ${THRESHOLDS.soilCriticalHigh}%. Risiko pembusukan akar — hentikan penyiraman dan cek drainase.`,
        timestamp: now,
      });
    } else if (value <= THRESHOLDS.soilWarningLow) {
      alerts.push({
        id: `soil-warning-${plotKey}`,
        level: 'warning',
        title: `${label} mulai kering`,
        message: `Kelembaban tanah ${value}%, mendekati ambang penyiraman.`,
        timestamp: now,
      });
    }
  };

  checkSoil(plot1, 'Kelembaban tanah Plot 1', 'plot1');
  checkSoil(plot2, 'Kelembaban tanah Plot 2', 'plot2');

  return alerts;
}
