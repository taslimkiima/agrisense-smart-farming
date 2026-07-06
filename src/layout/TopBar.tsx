/**
 * @file TopBar.tsx
 * @brief Enterprise-Grade Top Navigation Bar with Weather Ingress & Real-time Clock
 * ---------------------------------------------------------------------
 * Standard     : Production Grade UI/UX, Component Cleanliness
 * Features     : Real-time Live Clock, Weather Status Ingress, Notification Bell Integration
 */

import React, { useState, useEffect } from 'react';
import NotificationBell from '../components/NotificationBell';
import type { AlertItem } from '../utils/alertEngine';
import { FaCircle, FaUserCircle, FaSun, FaCloud, FaCloudRain, FaRegClock } from 'react-icons/fa';
import dayjs from 'dayjs';
import 'dayjs/locale/en'; // Standard English layout

dayjs.locale('en');

interface WeatherData {
  cloud_cover: number;
  weather_code: number;
  last_update: string;
}

interface TopBarProps {
  alertHistory: AlertItem[];
  activeAlertCount: number;
  isLive: boolean;
  lastUpdateLabel?: string;
  weatherData: WeatherData | null;
  cloudyHours?: number;
}

const getWeatherIcon = (code: number | undefined): React.JSX.Element => {
  if (code === undefined) return <FaCloud className="text-slate-400" />;
  if (code <= 3) return <FaSun className="animate-[spin_8s_linear_infinite] text-amber-500" />;
  if (code >= 51) return <FaCloudRain className="text-sky-500" />;
  return <FaCloud className="text-slate-400" />;
};

const getWeatherLabel = (code: number | undefined): string => {
  if (code === undefined) return 'N/A';
  if (code <= 3) return 'Partly Cloudy';
  if (code >= 51) return 'Rainy';
  return 'Overcast';
};

const TopBar: React.FC<TopBarProps> = ({ 
  alertHistory, 
  activeAlertCount, 
  isLive, 
  weatherData, 
  cloudyHours = 0 
}) => {
  const [timeText, setTimeText] = useState<string>(() => 
    dayjs().format('dddd, DD MMMM YYYY | HH:mm:ss')
  );

  // Live clock trigger for real-time dashboard ticking
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeText(dayjs().format('dddd, DD MMMM YYYY | HH:mm:ss'));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex flex-col items-stretch justify-between gap-4 border-b border-slate-200 bg-white px-6 py-3 shadow-sm md:flex-row md:items-center">
      
      {/* LEFT SIDE: Broker Connection Status & Integrated Weather Ingress */}
      <div className="flex flex-wrap items-center gap-4">
        {/* Connection Status */}
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-500 shadow-inner">
          <FaCircle className={`text-[8px] ${isLive ? 'animate-pulse text-emerald-500' : 'text-rose-500'}`} aria-hidden="true" />
          <span>{isLive ? 'Live' : 'Offline'}</span>
        </div>

        {/* External Weather Mini Widget */}
        <div className="flex items-center gap-2.5 border-l border-slate-200 pl-4 text-xs font-semibold text-slate-600">
          <div className="text-base" aria-hidden="true">
            {getWeatherIcon(weatherData?.weather_code)}
          </div>
          <div>
            <span className="text-slate-800">{getWeatherLabel(weatherData?.weather_code)}</span>
            <span className="ml-1.5 text-[11px] font-normal text-slate-400">
              (Clouds {weatherData?.cloud_cover ?? 0}% &middot; Overcast: {cloudyHours}h)
            </span>
          </div>
        </div>
      </div>

      {/* RIGHT SIDE: Real-time Clock, Administrator Identity, & Notifications */}
      <div className="flex items-center justify-between gap-5 md:justify-end">
        {/* Live Clock Metadata */}
        <div className="flex items-center gap-2 border-l-0 text-xs font-medium text-slate-400 md:border-l md:border-slate-200 md:pl-4">
          <FaRegClock className="text-sm text-slate-300" aria-hidden="true" />
          <span className="font-mono font-bold tracking-tight text-slate-600">{timeText}</span>
        </div>

        {/* Administrator Profiling */}
        <div className="hidden items-center gap-3 border-l border-slate-200 pl-5 sm:flex">
          <div className="text-right">
            <p className="text-xs font-black leading-none text-slate-800">Administrator</p>
            <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-emerald-600">Super Admin</p>
          </div>
          <FaUserCircle className="rounded-full text-2xl text-slate-400 shadow-sm" aria-hidden="true" />
        </div>

        <NotificationBell history={alertHistory} activeCount={activeAlertCount} />
      </div>
    </div>
  );
};

export default TopBar;