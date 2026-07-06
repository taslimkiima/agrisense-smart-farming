/**
 * @file InfoPage.tsx
 * @brief Information Hub and System Event Log Page
 * @description Displays system specification summary cards and a unified
 *              real-time automation event log for irrigation, lamp, and
 *              weather events recorded by the Python backend service.
 * Project : Smart Farming Monitoring and Control System
 * Version : 1.8
 */

import React from 'react';
import LogPanel from '../components/LogPanel';
import {
  FaLeaf, FaDatabase, FaWifi,
  FaMicrochip, FaBrain, FaCloudSun,
} from 'react-icons/fa';

// =============================================================================
// Configuration
// =============================================================================

const INFO_CARDS = [
  {
    icon:  <FaLeaf      className="text-emerald-500 text-base" />,
    bg:    'bg-emerald-50',
    label: 'System',
    value: 'AgriSense v1.8',
  },
  {
    icon:  <FaMicrochip className="text-violet-500 text-base" />,
    bg:    'bg-violet-50',
    label: 'Hardware',
    value: 'ESP32 DevKit',
  },
  {
    icon:  <FaDatabase  className="text-sky-500 text-base" />,
    bg:    'bg-sky-50',
    label: 'Database',
    value: 'Firebase RTDB',
  },
  {
    icon:  <FaBrain     className="text-amber-500 text-base" />,
    bg:    'bg-amber-50',
    label: 'ML Model',
    value: 'Random Forest',
  },
  {
    icon:  <FaCloudSun  className="text-orange-400 text-base" />,
    bg:    'bg-orange-50',
    label: 'Weather API',
    value: 'Open-Meteo',
  },
  {
    icon:  <FaWifi      className="text-teal-500 text-base" />,
    bg:    'bg-teal-50',
    label: 'Protocol',
    value: 'Wi-Fi / HTTPS',
  },
];

// =============================================================================
// Main Page Component
// =============================================================================

const InfoPage: React.FC = () => {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <div className="flex flex-col gap-6 p-6">

        {/* Page Header */}
        <div className="border-b border-slate-200 pb-4">
          <h1 className="text-xl font-black text-slate-800">
            Information Hub &amp; Logs
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            System operational overview and real-time automation event history.
          </p>
        </div>

        {/* System Specification Cards */}
        <div>
          <p className="mb-3 text-[11px] font-black uppercase tracking-wider text-slate-400">
            System Specifications
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {INFO_CARDS.map(card => (
              <div
                key={card.label}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className={`mb-2 flex h-8 w-8 items-center justify-center rounded-xl ${card.bg}`}>
                  {card.icon}
                </div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {card.label}
                </p>
                <p className="mt-0.5 text-xs font-black text-slate-700">
                  {card.value}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Event Log Panel */}
        <LogPanel />

      </div>
    </div>
  );
};

export default InfoPage;