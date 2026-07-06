/**
 * @file MonitoringCard.tsx
 * @brief Real-Time IoT Telemetry Indicator Metric Card
 * ---------------------------------------------------------------------
 */

import React from 'react';

interface MonitoringCardProps {
  title: string;
  value: string;
  icon?: React.ReactNode;
  variant?: 'neutral' | 'soil';
  percentage?: number;
}

const MonitoringCard: React.FC<MonitoringCardProps> = ({ title, value, icon, variant = 'neutral', percentage }) => {

  const getSoilTone = (pct: number) => {
    if (pct < 45) {
      return { 
        fill: 'from-amber-400 to-orange-500', 
        label: 'Dry', 
        text: 'text-orange-700 bg-orange-50 border-orange-200' 
      };
    }
    if (pct <= 75) {
      return { 
        fill: 'from-emerald-400 to-teal-600', 
        label: 'Optimal', 
        text: 'text-emerald-700 bg-emerald-50 border-emerald-200' 
      };
    }
    return { 
      fill: 'from-blue-400 to-indigo-600', 
      label: 'Wet', 
      text: 'text-indigo-700 bg-indigo-50 border-indigo-200' 
    };
  };

  const cardBaseStyle = "flex items-center gap-4 rounded-2xl border border-slate-950/[0.12] bg-white p-5 shadow-[0_4px_25px_-5px_rgba(0,0,0,0.04)] transition-all duration-300 hover:scale-[1.01] hover:border-slate-950/20 hover:shadow-[0_10px_30px_-5px_rgba(0,0,0,0.08)] font-sans antialiased cursor-default";

  if (variant === 'soil' && typeof percentage === 'number') {
    const tone = getSoilTone(percentage);
    const clamped = Math.max(0, Math.min(100, percentage));

    return (
      <div className={cardBaseStyle}>
        <div className="relative h-16 w-8 shrink-0 overflow-hidden rounded-full bg-slate-100 p-0.5 border border-slate-200 shadow-inner">
          <div
            className={`absolute bottom-0.5 left-0.5 right-0.5 rounded-full bg-gradient-to-t ${tone.fill} transition-all duration-1000`}
            style={{ height: `calc(${clamped}% - 4px)` }}
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">{title}</p>
          <p className="text-2xl font-black text-slate-900 tracking-tight leading-none my-1.5 font-mono">{value}</p>
          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-black border uppercase tracking-wider ${tone.text}`}>
            {tone.label}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className={cardBaseStyle}>
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-slate-500 border border-slate-200/60 text-xl shadow-inner">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">{title}</p>
        <p className="text-2xl font-black text-slate-900 tracking-tight leading-tight mt-1 font-mono">{value}</p>
      </div>
    </div>
  );
};

export default MonitoringCard;