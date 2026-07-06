/**
 * @file GuidePage.tsx
 * @brief User Guide & Data Dictionary with Solid Visual Anchoring UI/UX
 * ---------------------------------------------------------------------
 * Standard     : High-End Academic, Crisp Object Separation
 * Features     : Distinct Borders, Structural Elevation, Deep Contrast Shadows
 */

import React, { useState, useEffect } from 'react';
import { ref, onValue } from 'firebase/database';
import db from '../firebaseConfig.js';
import { 
  FaExclamationTriangle, FaSlidersH, FaChartLine, FaInfoCircle, FaDatabase
} from 'react-icons/fa';
import TopBar from '../layout/TopBar';
import { useAlerts } from '../hooks/useAlerts';

interface ControlData { 
  lamp: boolean; 
  plot1: boolean; 
  plot2: boolean; 
  cloudyHours?: number; 
}

interface WeatherStatus { 
  cloud_cover: number; 
  weather_code: number; 
  last_update: string; 
}

const GuidePage: React.FC = () => {
  const { activeAlerts, history } = useAlerts();
  const [controlData, setControlData] = useState<ControlData | null>(null);
  const [weather, setWeather] = useState<WeatherStatus | null>(null);

  useEffect(() => {
    const weatherRef = ref(db, 'weather_status');
    const controlRef = ref(db, 'control');

    // Real-time synchronization listeners containing complete garbage cleanup definitions
    const unsubscribeWeather = onValue(weatherRef, (snap) => setWeather(snap.val()));
    const unsubscribeControl = onValue(controlRef, (snap) => setControlData(snap.val()));

    return () => {
      unsubscribeWeather();
      unsubscribeControl();
    };
  }, []);

  const calculatedCloudyHours = controlData?.cloudyHours ?? 0;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 antialiased font-sans pb-12">
      
      {/* TOPBAR GLOBAL HEADER ASSEMBLY */}
      <TopBar 
        alertHistory={history} 
        activeAlertCount={activeAlerts.length} 
        isLive={true} 
        weatherData={weather}
        cloudyHours={calculatedCloudyHours}
      />

      <div className="p-4 sm:p-6 md:p-8">
        <div className="mx-auto max-w-4xl space-y-8">
          
          {/* MASTER HEADER CONTROL BOARD TITLE */}
          <header className="border-b border-slate-300 border-l-4 border-emerald-700 pb-4 pl-4">
            <h1 className="text-2xl font-black tracking-tight text-slate-900">
              System Manual &amp; Data Dictionary
            </h1>
            <p className="text-xs font-medium text-slate-500 md:text-sm">
              Practical instruction dashboard guidelines alongside database parameters mapping layouts for precision agritech stacks.
            </p>
          </header>

          {/* ================= SECTOR 1: OPERATIONAL WORKFLOW MAPS ================= */}
          <section className="space-y-4">
            <h2 className="flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-slate-500">
              <FaChartLine className="text-sm text-emerald-700" aria-hidden="true" /> 3 Straightforward Steps for Dashboard Operation
            </h2>
            
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {/* Step 1 Card Workspace */}
              <div className="flex flex-col items-center rounded-2xl border border-slate-950/[0.12] bg-white p-5 text-center shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] transition-all duration-300 hover:scale-[1.01] hover:border-emerald-600/40 hover:shadow-[0_10px_30px_-5px_rgba(0,0,0,0.08)]">
                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-full border border-blue-200 bg-blue-50 text-xs font-black text-blue-700 shadow-sm">
                  01
                </div>
                <FaChartLine className="mb-2 text-lg text-slate-500" aria-hidden="true" />
                <h3 className="text-xs font-black uppercase tracking-wide text-slate-900">Monitor Sensor Trends</h3>
                <p className="mt-2 text-[11px] font-medium leading-relaxed text-slate-500">
                  Track pot soil saturation curve movements. When indices plunge close to the critical baseline margin boundary of <span className="font-bold text-amber-600">50%</span>, it states moisture deficits.
                </p>
              </div>

              {/* Step 2 Card Workspace */}
              <div className="flex flex-col items-center rounded-2xl border border-slate-950/[0.12] bg-white p-5 text-center shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] transition-all duration-300 hover:scale-[1.01] hover:border-emerald-600/40 hover:shadow-[0_10px_30px_-5px_rgba(0,0,0,0.08)]">
                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-full border border-amber-200 bg-amber-50 text-xs font-black text-amber-700 shadow-sm">
                  02
                </div>
                <FaSlidersH className="mb-2 text-lg text-slate-500" aria-hidden="true" />
                <h3 className="text-xs font-black uppercase tracking-wide text-slate-900">Select Control State</h3>
                <p className="mt-2 text-[11px] font-medium leading-relaxed text-slate-500">
                  Turn on <span className="font-bold text-emerald-700">Automatic</span> mode to trigger algorithmic loop monitoring routines, or drop down to <span className="font-bold text-amber-600">Manual</span> control loops for operator overrides.
                </p>
              </div>

              {/* Step 3 Card Workspace */}
              <div className="flex flex-col items-center rounded-2xl border border-slate-950/[0.12] bg-white p-5 text-center shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] transition-all duration-300 hover:scale-[1.01] hover:border-emerald-600/40 hover:shadow-[0_10px_30px_-5px_rgba(0,0,0,0.08)]">
                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-xs font-black text-emerald-700 shadow-sm">
                  03
                </div>
                <FaDatabase className="mb-2 text-lg text-slate-500" aria-hidden="true" />
                <h3 className="text-xs font-black uppercase tracking-wide text-slate-900">Run Irrigation Pumps</h3>
                <p className="mt-2 text-[11px] font-medium leading-relaxed text-slate-500">
                  While operating under Manual control, flip the right switch to <span className="font-bold text-emerald-700">ON</span> to pipe micro-irrigation fluids, or use <span className="font-bold text-rose-600">OFF</span> to close valve relays.
                </p>
              </div>
            </div>
          </section>

          {/* ================= SEKTOR 2: THRESHOLD LIMIT DEFINITIONS ================= */}
          <section className="space-y-4">
            <h2 className="flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-slate-500">
              <FaInfoCircle className="text-sm text-emerald-700" aria-hidden="true" /> Standard Pot Soil Moisture Safety Threshold Frameworks
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {/* Critical Index Tile */}
              <div className="flex items-start gap-3 rounded-2xl border border-rose-950/[0.15] bg-rose-50/60 p-4 shadow-[0_2px_12px_-3px_rgba(0,0,0,0.02)]">
                <FaExclamationTriangle className="mt-0.5 shrink-0 animate-pulse text-base text-rose-600" aria-hidden="true" />
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wide text-rose-950">Below 50% (Dry Bounding)</h4>
                  <p className="mt-1 text-[11px] font-medium leading-relaxed text-rose-800/90">Critical ground saturation parameters. Engage micro-irrigation lines immediately to shield roots from permanent wilting damage.</p>
                </div>
              </div>

              {/* Optimal Range Tile */}
              <div className="flex items-start gap-3 rounded-2xl border border-emerald-950/[0.15] bg-emerald-50/60 p-4 shadow-[0_2px_12px_-3px_rgba(0,0,0,0.02)]">
                <div className="mt-0.5 shrink-0 text-base font-bold text-emerald-600">✓</div>
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wide text-emerald-950">50% – 85% (Optimal Baseline)</h4>
                  <p className="mt-1 text-[11px] font-medium leading-relaxed text-emerald-800/90">Peak environmental parameters for soil infrastructure. Water content capacities remain perfectly optimized.</p>
                </div>
              </div>

              {/* Flooded Saturation Tile */}
              <div className="flex items-start gap-3 rounded-2xl border border-blue-950/[0.15] bg-blue-50/60 p-4 shadow-[0_2px_12px_-3px_rgba(0,0,0,0.02)]">
                <FaInfoCircle className="mt-0.5 shrink-0 text-base text-blue-600" aria-hidden="true" />
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wide text-blue-950">Above 85% (Oversaturated)</h4>
                  <p className="mt-1 text-[11px] font-medium leading-relaxed text-blue-800/90">The plant pot medium is oversaturated or flooded. Restrict pump activity states to block root decay hazards.</p>
                </div>
              </div>
            </div>
          </section>

          {/* ================= SEKTOR 3: ARCHITECTURE DATA DICTIONARY REGISTRY ================= */}
          <section className="rounded-2xl border border-slate-950/[0.12] bg-white p-5 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] space-y-5">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-xs text-slate-700">
                <FaDatabase aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-xs font-black uppercase tracking-wider text-slate-800">System Glossary &amp; Data Dictionary Map</h2>
                <p className="text-[10px] font-medium text-slate-400">Structural schema tracking database JSON path variable keys directly to active visual field dashboard displays.</p>
              </div>
            </div>

            {/* RIGID METRIC DATA TABLE DESIGN */}
            <div className="overflow-x-auto rounded-xl border border-slate-950/[0.12]">
              <table className="w-full border-collapse text-left text-xs table-fixed">
                <thead>
                  <tr className="border-b border-slate-950/[0.12] bg-slate-50 text-[10px] font-black uppercase tracking-wider text-slate-500">
                    <th className="w-5/12 p-3.5 pl-4 tracking-wide">Firebase Database JSON Node Path</th>
                    <th className="w-7/12 p-3.5 tracking-wide">Real Field Parameter Identification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-950/[0.08] font-medium text-slate-700">
                  <tr className="transition-colors hover:bg-slate-50/80">
                    <td className="break-all bg-slate-50/30 p-3.5 pl-4 font-mono text-[11px] font-bold text-emerald-800">data/plot1</td>
                    <td className="p-3.5 font-black text-slate-900">Pot Sector 1 Soil Moisture Content Value</td>
                  </tr>
                  <tr className="transition-colors hover:bg-slate-50/80">
                    <td className="break-all bg-slate-50/30 p-3.5 pl-4 font-mono text-[11px] font-bold text-emerald-800">data/plot2</td>
                    <td className="p-3.5 font-black text-slate-900">Pot Sector 2 Soil Moisture Content Value</td>
                  </tr>
                  <tr className="transition-colors hover:bg-slate-50/80">
                    <td className="break-all bg-slate-50/30 p-3.5 pl-4 font-mono text-[11px] font-bold text-blue-800">pump_duration</td>
                    <td className="p-3.5 font-black text-slate-900">Active Irrigation Pump Output Operation Timer (Seconds)</td>
                  </tr>
                  <tr className="transition-colors hover:bg-slate-50/80">
                    <td className="break-all bg-slate-50/30 p-3.5 pl-4 font-mono text-[11px] font-bold text-amber-800">cloudyHours</td>
                    <td className="p-3.5 font-black text-slate-900">Accumulated Total Overcast Clock Hours Registry</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

        </div>
      </div>
    </div>
  );
};

export default GuidePage;