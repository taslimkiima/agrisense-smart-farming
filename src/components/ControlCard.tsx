/**
 * @file ControlCard.tsx (Optimized Compact Actuator Hub with Quick Guide)
 * ----------------------------------------------------------------------------------
 */

import React, { useState, useEffect } from 'react';
import { FaRobot, FaUserCog, FaStopwatch, FaLightbulb, FaLeaf, FaQuestionCircle, FaInfoCircle } from 'react-icons/fa';

interface ActuatorItemProps {
  title: string;
  icon: React.ReactNode;
  deviceStatus: boolean | undefined;
  isAutoMode: boolean | undefined;
  onDeviceChange: (status: boolean) => void;
  onAutoToggle: (status: boolean) => void;
  pumpDuration?: number;
}

const ActuatorRow: React.FC<ActuatorItemProps> = ({
  title, icon, deviceStatus, isAutoMode, onDeviceChange, onAutoToggle, pumpDuration = -1
}) => {
  const [liveSeconds, setLiveSeconds] = useState<number>(0);
  const hasValidDuration = pumpDuration !== undefined && pumpDuration >= 0 && pumpDuration < 86400;

  useEffect(() => {
    setLiveSeconds(hasValidDuration ? pumpDuration : 0);
  }, [pumpDuration, hasValidDuration]);

  useEffect(() => {
    if (!hasValidDuration) return;
    const intervalId = setInterval(() => setLiveSeconds((prev) => prev + 1), 1000);
    return () => clearInterval(intervalId);
  }, [hasValidDuration]);

  const isOn = deviceStatus === true;
  const isIrrigation = title.toLowerCase().includes('pump') || title.toLowerCase().includes('irrigation');

  return (
    <div className="flex flex-col p-4 rounded-xl border border-slate-950/[0.08] bg-slate-50/50 gap-3 transition-all duration-200 hover:bg-slate-50 hover:border-slate-950/15 hover:shadow-[0_4px_12px_-2px_rgba(0,0,0,0.03)]">
      <div className="flex items-center justify-between w-full border-b border-slate-950/[0.06] pb-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs transition-all duration-300 ${isOn ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20' : 'bg-slate-200 text-slate-500'}`}>
            {icon}
          </div>
          <p className="text-xs font-black text-slate-800 truncate tracking-tight">{title}</p>
        </div>

        {isIrrigation && hasValidDuration && isOn && (
          <div className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200/60 text-emerald-700 font-mono text-[10px] font-bold shadow-sm animate-pulse">
            <FaStopwatch className="text-[9px]" />
            <span>{liveSeconds}s</span>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-4 w-full">
        {/* Toggle Mode */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onAutoToggle(!isAutoMode)}
            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors shadow-inner focus:outline-none ${isAutoMode ? 'bg-emerald-600' : 'bg-slate-300'}`}
          >
            <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-md transition-transform ${isAutoMode ? 'translate-x-4.5' : 'translate-x-0.5'}`} />
          </button>
          <span className={`text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 ${isAutoMode ? 'text-emerald-600' : 'text-amber-600'}`}>
            {isAutoMode ? <><FaRobot className="text-[11px]" /> Automatic</> : <><FaUserCog className="text-[11px]" /> Manual</>}
          </span>
        </div>

        {/* ON / OFF Switcher */}
        <div className="flex rounded-lg overflow-hidden border border-slate-300/80 shrink-0 shadow-sm text-[10px] font-bold uppercase tracking-wider">
          <button
            type="button"
            onClick={() => onDeviceChange(true)}
            disabled={isAutoMode}
            className={`px-3 py-1.5 transition-colors ${isAutoMode ? 'bg-slate-100 text-slate-300 cursor-not-allowed' : isOn ? 'bg-emerald-600 text-white font-black shadow-inner' : 'bg-white text-slate-600 hover:bg-slate-50'}`}
          >
            ON
          </button>
          <button
            type="button"
            onClick={() => onDeviceChange(false)}
            disabled={isAutoMode}
            className={`px-3 py-1.5 transition-colors ${isAutoMode ? 'bg-slate-100 text-slate-300 cursor-not-allowed' : !isOn ? 'bg-rose-500 text-white font-black shadow-inner' : 'bg-white text-slate-600 hover:bg-slate-50'}`}
          >
            OFF
          </button>
        </div>
      </div>
    </div>
  );
};

interface ControlHubProps {
  controlData: any;
  latestData: any;
  handleControlChange: (key: string, status: boolean, label: string) => void;
}

const ControlCard: React.FC<ControlHubProps> = ({ controlData, latestData, handleControlChange }) => {
  return (
    <section className="rounded-2xl border border-slate-950/[0.12] bg-white p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] flex flex-col justify-between h-full font-sans antialiased">
      <div>
        <h2 className="mb-4 text-center text-xs font-black uppercase tracking-widest text-slate-400 border-b border-slate-100 pb-2.5">
          Integrated Actuator Control Hub
        </h2>
        <div className="space-y-3">
          <ActuatorRow
            title="Supplemental Light System"
            icon={<FaLightbulb aria-hidden="true" />}
            deviceStatus={controlData?.lamp}
            isAutoMode={controlData?.['auto-lamp']}
            onDeviceChange={(s) => handleControlChange('lamp', s, 'Supplemental Light')}
            onAutoToggle={(s) => handleControlChange('autoLamp', s, 'Light Auto Mode')}
          />
          <ActuatorRow
            title="Plot 1 Irrigation Pump"
            icon={<FaLeaf aria-hidden="true" />}
            deviceStatus={controlData?.plot1}
            isAutoMode={controlData?.['auto-plot1']}
            onDeviceChange={(s) => handleControlChange('plot1', s, 'Plot 1 Irrigation')}
            onAutoToggle={(s) => handleControlChange('autoPlot1', s, 'Plot 1 Auto Mode')}
            pumpDuration={latestData?.pump_duration !== undefined ? Number(latestData.pump_duration) : -1}
          />
          <ActuatorRow
            title="Plot 2 Irrigation Pump"
            icon={<FaLeaf aria-hidden="true" />}
            deviceStatus={controlData?.plot2}
            isAutoMode={controlData?.['auto-plot2']}
            onDeviceChange={(s) => handleControlChange('plot2', s, 'Plot 2 Irrigation')}
            onAutoToggle={(s) => handleControlChange('autoPlot2', s, 'Plot 2 Auto Mode')}
            pumpDuration={latestData?.pump_duration !== undefined ? Number(latestData.pump_duration) : -1}
          />
        </div>

        {controlData?.state === 'set-apply' && (
          <div className="mt-3.5 flex items-center justify-center gap-2 rounded-xl bg-amber-50 border border-amber-200/70 py-2.5 shadow-sm animate-pulse">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-500" />
            </span>
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-700">Hardware Syncing...</span>
          </div>
        )}
      </div>

      {/* Sektor Panduan di Bawah */}
      <div className="mt-6 pt-4 border-t border-slate-950/[0.06] bg-slate-50/40 -mx-5 -mb-5 p-5 rounded-b-2xl shadow-inner">
        <p className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2.5">
          <FaQuestionCircle className="text-slate-400 text-xs" aria-hidden="true" /> Quick Console Guide:
        </p>
        <ul className="space-y-2 text-[11px] text-slate-500 leading-relaxed font-medium">
          <li className="flex items-start gap-1.5">
            <span className="text-emerald-600 font-bold">1.</span>
            <span>Switch the circular toggle to <strong className="text-emerald-700 font-black">Automatic</strong> mode to let the AI agent manage the ecosystem framework.</span>
          </li>
          <li className="flex items-start gap-1.5">
            <span className="text-amber-600 font-bold">2.</span>
            <span>When switched to <strong className="text-amber-700 font-black">Manual</strong> mode, you gain full authorization over the devices via the <strong className="text-slate-800 font-black">ON | OFF</strong> switches on the right.</span>
          </li>
        </ul>
        <div className="mt-3.5 flex items-start gap-2 text-[10px] bg-white border border-slate-950/[0.08] p-2.5 rounded-xl text-slate-400 font-medium leading-normal shadow-sm">
          <FaInfoCircle className="text-amber-500 shrink-0 mt-0.5" aria-hidden="true" />
          <span>When <strong>Automatic mode is active</strong>, the physical ON/OFF buttons are locked (*disabled*) to ensure hardware ecosystem security.</span>
        </div>
      </div>
    </section>
  );
};

export default ControlCard;