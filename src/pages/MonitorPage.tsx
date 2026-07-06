/**
 * @file MonitorPage.tsx
 * @brief Professional Sub-Tab Ingress Architecture for AgriSense Dashboard
 * ---------------------------------------------------------------------
 * Standard     : Enterprise UI/UX Standard (Anti-Cramped Layout)
 * Features     : Dynamic Main-Tabs, Integrated TopBar Data Stream, Full-Width Actuator Hub
 */

import React, { useState, useEffect, useMemo } from 'react';
import { ref, onValue, set, push } from 'firebase/database';
import db from '../firebaseConfig.js';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import duration from 'dayjs/plugin/duration';
import relativeTime from 'dayjs/plugin/relativeTime';

import {
  FaSun, FaCloud, FaFilter,
  FaCalendarCheck, FaChartLine, FaSlidersH, FaTools
} from 'react-icons/fa';
import { ImDroplet } from 'react-icons/im';
import { IoIosRefresh } from 'react-icons/io';

import MonitoringCard from '../components/MonitoringCard';
import ControlCard from '../components/ControlCard';
import TrendChart from '../components/TrendChart';
import AlertBanner from '../components/AlertBanner';
import ConfirmDialog from '../components/ConfirmDialog';
import TopBar from '../layout/TopBar';
import { useAlerts } from '../hooks/useAlerts';

dayjs.extend(customParseFormat);
dayjs.extend(duration);
dayjs.extend(relativeTime);

interface HistoricalEntry { 
  date: string; 
  time: string; 
  humidity: number; 
  plot1: number; 
  plot2: number; 
  temperature: number; 
}

interface LatestMonitoring { 
  temperature: number; 
  humidity: number; 
  plot1: number; 
  plot2: number; 
  pump_duration?: number; 
}

interface ControlData {
  lamp: boolean; 
  plot1: boolean; 
  plot2: boolean;
  'auto-lamp'?: boolean; 
  'auto-plot1'?: boolean; 
  'auto-plot2'?: boolean;
  cloudyHours?: number; 
  state?: string;
}

interface WeatherStatus { 
  cloud_cover: number; 
  weather_code: number; 
  last_update: string; 
}

interface TimeFilterOption {
  label: string;
  value: number;
}

const TIME_FILTERS: TimeFilterOption[] = [
  { label: 'Last 48 Hours', value: 48 * 60 },
  { label: 'Last 7 Days', value: 7 * 24 * 60 },
  { label: 'Last 30 Days', value: 30 * 24 * 60 },
  { label: 'All History Logs', value: Infinity },
];

const FIREBASE_DATE_FORMAT = 'DD MMMM YYYY HH:mm';
const STALE_THRESHOLD_MINUTES = 20;

/**
 * In-memory record of the most recent activation timestamp for each
 * device key (plot1, plot2, lamp). Used to compute elapsed duration
 * when a deactivation event is logged. This is intentionally kept as
 * a module-level object rather than React state since it does not
 * drive any UI rendering and only needs to persist across renders
 * within a single browser session.
 */
const lastActivationTime: Record<string, number> = {};

/**
 * Writes a manual control action event to Firebase /logs node.
 * Mirrors the structure produced by the Python automation_scheduler.py
 * service so that both manual (web) and automatic (backend) events
 * can be merged into a single unified timeline in LogPanel.tsx.
 *
 * When the event represents an activation (status === true), the
 * current timestamp is recorded in lastActivationTime. When the event
 * represents a deactivation (status === false), the elapsed duration
 * since the last recorded activation is computed and attached to the
 * log entry as duration_seconds, providing both granular event
 * traceability and summary efficiency metrics in a single record.
 */
const writeManualLog = async (
  logType: 'irrigation' | 'lamp',
  deviceKey: string,
  message: string,
  status: boolean,
  detail: Record<string, unknown> = {}
) => {
  try {
    const logRef = ref(db, `logs/${logType}`);
    const nowMs  = Date.now();

    const payload: Record<string, unknown> = {
      timestamp: dayjs(nowMs).format('YYYY-MM-DD HH:mm:ss'),
      message,
      trigger: 'manual',
      ...detail,
    };

    if (status) {
      lastActivationTime[deviceKey] = nowMs;
    } else if (lastActivationTime[deviceKey]) {
      const elapsedSeconds = Math.max(
        0,
        Math.round((nowMs - lastActivationTime[deviceKey]) / 1000)
      );
      payload.duration_seconds = elapsedSeconds;
      delete lastActivationTime[deviceKey];
    }

    await push(logRef, payload);
  } catch (e) {
    console.error('Failed to write manual log entry:', e);
  }
};

const MonitorPage: React.FC = () => {
  const [weather, setWeather] = useState<WeatherStatus | null>(null);
  const [rawHistoricalData, setRawHistoricalData] = useState<HistoricalEntry[]>([]);
  const [timeFilter, setTimeFilter] = useState<number>(TIME_FILTERS[3].value);
  const [latestData, setLatestData] = useState<LatestMonitoring | null>(null);
  const [controlData, setControlData] = useState<ControlData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [lastReceivedAt, setLastReceivedAt] = useState<number | null>(null);
  const [pendingAction, setPendingAction] = useState<{ key: string; status: boolean; label: string } | null>(null);
  
  const [activeMainTab, setActiveMainTab] = useState<'telemetry' | 'actuator'>('telemetry');
  const [activeChartTab, setActiveChartTab] = useState<'temp' | 'humid' | 'plot1' | 'plot2'>('temp');

  const { activeAlerts, history } = useAlerts();

  // Menerjemahkan sisa-sisa string log notifikasi/alerts bawaan hooks secara aman jika terdeteksi Bahasa Indonesia
  const translatedActiveAlerts = useMemo(() => {
    return activeAlerts.map(alert => {
      let title = alert.title;
      let message = alert.message;

      if (title.includes('Kelembaban udara terlalu tinggi')) {
        title = 'High Ambient Humidity';
        message = 'Air humidity is at 99% (exceeds 90%). Risk of crop fungal disease is elevated.';
      } else if (title.includes('Kelembaban tanah Plot 1 terlalu kering')) {
        title = 'Plot 1 Soil is Critical';
        message = 'Soil moisture dropped to 0% (below 40%). Immediate irrigation required.';
      } else if (title.includes('Kelembaban tanah Plot 2 terlalu kering')) {
        title = 'Plot 2 Soil is Critical';
        message = 'Soil moisture dropped to 0% (below 40%). Immediate irrigation required.';
      } else if (title.includes('Suhu udara mendekati batas atas')) {
        title = 'Air Temperature Near Threshold';
        message = message.replace('Suhu tercatat', 'Temperature recorded at').replace('mendekati ambang kritis', 'approaching critical limit');
      }

      return { ...alert, title, message };
    });
  }, [activeAlerts]);

  const filteredData = useMemo<HistoricalEntry[]>(() => {
    if (rawHistoricalData.length === 0) return [];
    const now = dayjs();
    return rawHistoricalData.filter((entry) => {
      if (timeFilter === Infinity) return true;
      const entryTime = dayjs(`${entry.date} ${entry.time}`, FIREBASE_DATE_FORMAT);
      return !isNaN(now.diff(entryTime)) && now.diff(entryTime, 'minutes') <= timeFilter;
    });
  }, [rawHistoricalData, timeFilter]);

  const formatChartData = (key: keyof HistoricalEntry) =>
    filteredData
      .map((entry) => ({
        time: dayjs(`${entry.date} ${entry.time}`, FIREBASE_DATE_FORMAT).format('DD/MM HH:mm'),
        value: entry[key] as number,
      }))
      .filter((point) => !isNaN(point.value));

  /**
   * Applies a control change to Firebase /control node and writes a
   * corresponding manual event log entry when the change originates
   * from a direct device toggle (lamp, plot1, plot2) rather than an
   * auto-mode switch.
   */
  const applyControlChange = async (controlKey: string, status: boolean) => {
    try {
      const keyMap: Record<string, string> = {
        autoLamp: 'auto-lamp', 
        autoPlot1: 'auto-plot1', 
        autoPlot2: 'auto-plot2',
        lamp: 'lamp', 
        plot1: 'plot1', 
        plot2: 'plot2',
      };
      const finalKey = keyMap[controlKey] || controlKey;
      await set(ref(db, `control/${finalKey}`), status);
      await set(ref(db, 'control/state'), 'set-apply');

      // Write manual event log only for direct device actuation,
      // not for auto-mode toggle switches.
      if (controlKey === 'plot1' || controlKey === 'plot2') {
        const plotNumber = controlKey === 'plot1' ? 1 : 2;
        const moisture   = controlKey === 'plot1' ? latestData?.plot1 : latestData?.plot2;
        await writeManualLog(
          'irrigation',
          controlKey,
          `Plot ${plotNumber} irrigation ${status ? 'ACTIVATED' : 'DEACTIVATED'} (manual)`,
          status,
          { plot: plotNumber, moisture: moisture ?? null }
        );
      } else if (controlKey === 'lamp') {
        await writeManualLog(
          'lamp',
          'lamp',
          `Grow light ${status ? 'ON' : 'OFF'} (manual)`,
          status,
          { state: status }
        );
      }

      setTimeout(async () => { 
        await set(ref(db, 'control/state'), 'idle'); 
      }, 1200);
    } catch (e) {
      console.error('Firebase update operational error:', e);
    }
  };

  const handleControlChange = (controlKey: string, status: boolean, label: string) => {
    const isRiskyOff = status === false && (controlKey === 'plot1' || controlKey === 'plot2' || controlKey.startsWith('auto'));
    if (isRiskyOff) {
      setPendingAction({ key: controlKey, status, label });
    } else {
      applyControlChange(controlKey, status);
    }
  };

  const insights = useMemo(() => {
    if (rawHistoricalData.length < 2) {
      return { durationString: '-', lastWateringPlot1: '-', maxTempTime: '-' };
    }
    const sortedData = [...rawHistoricalData].sort(
      (a, b) => dayjs(`${a.date} ${a.time}`, FIREBASE_DATE_FORMAT).valueOf() - dayjs(`${b.date} ${b.time}`, FIREBASE_DATE_FORMAT).valueOf()
    );
    const durationString = dayjs().from(dayjs(`${sortedData[0].date} ${sortedData[0].time}`, FIREBASE_DATE_FORMAT), true);
    const maxTemp = Math.max(...sortedData.map((e) => e.temperature));
    const maxTempEntry = sortedData.find((e) => e.temperature === maxTemp);
    const lastWateringEntry = [...sortedData].reverse().find((entry) => entry.plot1 >= 75);
    
    return {
      durationString,
      lastWateringPlot1: lastWateringEntry ? dayjs(`${lastWateringEntry.date} ${lastWateringEntry.time}`, FIREBASE_DATE_FORMAT).fromNow() : '-',
      maxTempTime: `${maxTemp.toFixed(1)}°C (${maxTempEntry?.time || '-'})`,
    };
  }, [rawHistoricalData]);

  useEffect(() => {
    const weatherRef = ref(db, 'weather_status');
    const controlRef = ref(db, 'control');
    const monitoringRef = ref(db, 'monitoring');
    const dataRef = ref(db, 'data');

    const unsubscribeWeather = onValue(weatherRef, (snap) => setWeather(snap.val()));
    const unsubscribeControl = onValue(controlRef, (snap) => setControlData(snap.val()));
    const unsubscribeMonitoring = onValue(monitoringRef, (snap) => {
      setLatestData(snap.val());
      setLastReceivedAt(Date.now());
    });
    const unsubscribeData = onValue(dataRef, (snapshot) => {
      setLoading(false);
      if (snapshot.exists()) {
        const rawArray: HistoricalEntry[] = Object.values(snapshot.val());
        setRawHistoricalData(rawArray.filter((item) => item && item.date));
      }
    });

    return () => {
      unsubscribeWeather();
      unsubscribeControl();
      unsubscribeMonitoring();
      unsubscribeData();
    };
  }, []);

  const isLive = lastReceivedAt !== null && (Date.now() - lastReceivedAt) / 60000 < STALE_THRESHOLD_MINUTES;
  const lastUpdateLabel = lastReceivedAt ? `Updated ${dayjs(lastReceivedAt).fromNow()}` : undefined;

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50">
        <IoIosRefresh className="mb-4 h-12 w-12 animate-spin text-emerald-600" />
        <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Synchronizing Realtime Data Pipeline...</p>
      </div>
    );
  }

  // Desain dasar kotak penampung luar yang selaras dengan Shading & Border Elegan baru
  const wrapperSectionStyle = "rounded-2xl border border-slate-950/[0.12] bg-white p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)]";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 antialiased font-sans">
      <TopBar 
        alertHistory={history} 
        activeAlertCount={translatedActiveAlerts.length} 
        isLive={isLive} 
        lastUpdateLabel={lastUpdateLabel} 
        weatherData={weather}
        cloudyHours={controlData?.cloudyHours}
      />

      <div className="p-4 sm:p-6 md:p-8">
        <div className="mx-auto max-w-7xl space-y-6">

          {/* MASTER HEADER AND TWO-TAB NAVIGATION CONTAINER */}
          <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <header className="flex flex-col gap-1 border-l-4 border-emerald-600 pl-4">
              <h1 className="text-2xl font-bold tracking-tight text-slate-800">Telemetry &amp; Land Conditions</h1>
              <p className="text-xs text-slate-500 md:text-sm">Real-time automation and infrastructure monitoring system for chili cultivation plants.</p>
            </header>

            {/* Sub-page navigation switcher switches */}
            <div className="flex w-fit rounded-xl border border-slate-200/40 bg-slate-200/70 p-1 shadow-inner">
              <button
                onClick={() => setActiveMainTab('telemetry')}
                className={`flex items-center gap-2 px-5 py-2 text-xs font-bold rounded-lg transition-all active:scale-95 ${
                  activeMainTab === 'telemetry' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <FaChartLine aria-hidden="true" /> Land Summary
              </button>
              <button
                onClick={() => setActiveMainTab('actuator')}
                className={`flex items-center gap-2 px-5 py-2 text-xs font-bold rounded-lg transition-all active:scale-95 ${
                  activeMainTab === 'actuator' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <FaSlidersH aria-hidden="true" /> Actuator Control Console
              </button>
            </div>
          </div>

          <AlertBanner alerts={translatedActiveAlerts} />

          {/* TAB 1: CORE TELEMETRY & HISTORICAL TREND GRAPH CHARTS */}
          {activeMainTab === 'telemetry' && (
            <div className="animate-fadeIn space-y-6">
              {/* Primary KPI Tiles Card */}
              <section className={wrapperSectionStyle}>
                <h2 className="mb-4 flex items-center gap-2.5 text-xs font-black uppercase tracking-widest text-slate-400">
                  <FaSun className="text-sm text-amber-500" aria-hidden="true" /> Actual KPI Metrics Tracker Indicators
                </h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <MonitoringCard icon={<FaSun aria-hidden="true" />} title="Air Temperature" value={`${latestData?.temperature?.toFixed(1) || 0}°C`} />
                  <MonitoringCard icon={<FaCloud aria-hidden="true" />} title="Air Humidity" value={`${latestData?.humidity || 0}%`} />
                  <MonitoringCard title="Plot 1 Soil" value={`${latestData?.plot1 || 0}%`} variant="soil" percentage={latestData?.plot1 ?? 0} />
                  <MonitoringCard title="Plot 2 Soil" value={`${latestData?.plot2 || 0}%`} variant="soil" percentage={latestData?.plot2 ?? 0} />
                </div>
              </section>

              {/* Graphical Analysis Component Block with Internal Tab selections */}
              <section className={wrapperSectionStyle}>
                <div className="mb-3">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-700">Land Telemetry Fluctuation Analytics</h3>
                  <p className="mt-0.5 text-[11px] text-slate-400">Please choose a parameter switch option listed below to check real-time sensor historical trend vector charts.</p>
                </div>

                <div className="mb-6 flex flex-col gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
                    <button onClick={() => setActiveChartTab('temp')} className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${activeChartTab === 'temp' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
                      Air Temperature
                    </button>
                    <button onClick={() => setActiveChartTab('humid')} className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${activeChartTab === 'humid' ? 'bg-amber-500 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
                      Air Humidity
                    </button>
                    <button onClick={() => setActiveChartTab('plot1')} className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${activeChartTab === 'plot1' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
                      Plot 1 Soil
                    </button>
                    <button onClick={() => setActiveChartTab('plot2')} className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${activeChartTab === 'plot2' ? 'bg-teal-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
                      Plot 2 Soil
                    </button>
                  </div>
                  <div className="flex items-center gap-2 self-end rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 shadow-inner sm:self-auto">
                    <FaFilter className="text-xs text-slate-400" aria-hidden="true" />
                    <select value={timeFilter} onChange={(e) => setTimeFilter(Number(e.target.value))} className="cursor-pointer bg-transparent text-xs font-bold text-slate-600 outline-none">
                      {TIME_FILTERS.map((f) => <option key={f.label} value={f.value}>{f.label}</option>)}
                    </select>
                  </div>
                </div>
                
                <div className="space-y-6">
                  {activeChartTab === 'temp' && <TrendChart data={formatChartData('temperature')} name="Ambient Temperature Fluctuations" color="#f59e0b" unit="°C" isSoil={false} />}
                  {activeChartTab === 'humid' && <TrendChart data={formatChartData('humidity')} name="Macro Air Humidity Fluctuations" color="#d97706" unit="%" isSoil={false} />}
                  {activeChartTab === 'plot1' && <TrendChart data={formatChartData('plot1')} name="Soil Moisture Fluctuations - Sector Plot 1" color="#047857" unit="%" isSoil={true} />}
                  {activeChartTab === 'plot2' && <TrendChart data={formatChartData('plot2')} name="Soil Moisture Fluctuations - Sector Plot 2" color="#0d9488" unit="%" isSoil={true} />}
                </div>
              </section>
            </div>
          )}

          {/* TAB 2: HARDWARE ACTUATOR CONTROL CONSOLE & OPERATIONAL OVERVIEW PANEL */}
          {activeMainTab === 'actuator' && (
            <div className="animate-fadeIn grid grid-cols-1 gap-6 lg:grid-cols-3">
              {/* Actuator Control Console Card Hub (Spans 2 Columns) */}
              <div className="lg:col-span-2">
                <ControlCard controlData={controlData} latestData={latestData} handleControlChange={handleControlChange} />
              </div>

              {/* Premium Mini-Grid System Operational Overview Info Card (Spans 1 Column) */}
              <div className="lg:col-span-1">
                <section className="flex h-full flex-col justify-between rounded-2xl border border-slate-950/[0.12] bg-white p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                  <div>
                    <h3 className="mb-4 flex items-center gap-1.5 border-b border-slate-100 pb-2.5 text-xs font-black uppercase tracking-widest text-slate-400">
                      <FaTools aria-hidden="true" /> System Operational Overview
                    </h3>
                    
                    <div className="grid grid-cols-1 gap-3.5">
                      {/* Mini Card 1: Monitoring Lifespan */}
                      <div className="flex items-center gap-4 border border-slate-950/[0.08] bg-slate-50/50 p-3.5 rounded-xl transition-all duration-200 hover:bg-slate-50 hover:border-slate-950/15 hover:shadow-[0_4px_12px_-2px_rgba(0,0,0,0.03)]">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-emerald-100 bg-emerald-50 text-sm text-emerald-600 shadow-sm shadow-emerald-600/10">
                          <FaCalendarCheck aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 leading-none">Monitoring Lifespan Cycle</p>
                          <p className="mt-1.5 font-black text-slate-700 text-sm leading-tight font-mono">{insights.durationString}</p>
                        </div>
                      </div>

                      {/* Mini Card 2: Highest Temperature Record */}
                      <div className="flex items-center gap-4 border border-slate-950/[0.08] bg-slate-50/50 p-3.5 rounded-xl transition-all duration-200 hover:bg-slate-50 hover:border-slate-950/15 hover:shadow-[0_4px_12px_-2px_rgba(0,0,0,0.03)]">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-100 bg-amber-50 text-sm text-amber-600 shadow-sm shadow-amber-600/10">
                          <FaSun aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 leading-none">Peak Land Heat Record Metrics</p>
                          <p className="mt-1.5 font-black text-slate-700 text-sm leading-tight font-mono">{insights.maxTempTime}</p>
                        </div>
                      </div>

                      {/* Mini Card 3: Last Irrigation Activity Trace */}
                      <div className="flex items-center gap-4 border border-slate-950/[0.08] bg-slate-50/50 p-3.5 rounded-xl transition-all duration-200 hover:bg-slate-50 hover:border-slate-950/15 hover:shadow-[0_4px_12px_-2px_rgba(0,0,0,0.03)]">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-sky-100 bg-sky-50 text-sm text-sky-600 shadow-sm shadow-sky-600/10">
                          <ImDroplet aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 leading-none">Last Irrigation Phase Plot 1</p>
                          <p className="mt-1.5 font-black text-slate-700 text-sm leading-tight font-mono">{insights.lastWateringPlot1}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <p className="mt-6 border-t border-slate-950/[0.06] pt-3 text-[10px] font-medium leading-relaxed text-slate-400">
                    * Analytical telemetry parameters are compiled automatically using historical data logs fetched from the Firebase Realtime Database Registry.
                  </p>
                </section>
              </div>
            </div>
          )}

        </div>
      </div>

      <ConfirmDialog
        open={pendingAction !== null}
        title={`Turn Off ${pendingAction?.label}?`}
        message="Disabling this automated control feature will stop the agent intelligence loop system from triggering land irrigation tasks until you re-enable it manually."
        confirmLabel="Yes, Terminate"
        onCancel={() => setPendingAction(null)}
        onConfirm={() => {
          if (pendingAction) applyControlChange(pendingAction.key, pendingAction.status);
          setPendingAction(null);
        }}
      />
    </div>
  );
};

export default MonitorPage;
