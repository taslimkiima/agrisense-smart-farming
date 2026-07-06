/**
 * @file Sidebar.tsx
 * @brief Premium Dashboard Sidebar Navigation Component
 * @description Renders the collapsible left-side navigation panel with
 *              route-aware active state highlighting, institutional
 *              branding assets, and utility action buttons.
 * Project : Smart Farming Monitoring and Control System
 * Version : 1.8
 */

import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  FaChartBar, FaChartLine, FaQuestionCircle,
  FaBug, FaWhatsapp, FaSignOutAlt, FaChevronLeft,
  FaHistory,
} from 'react-icons/fa';
import type { IconType } from 'react-icons';

// =============================================================================
// Type Definitions
// =============================================================================

interface SidebarProps {
  onLogout:         () => void;
  isCollapsed:      boolean;
  onToggleCollapse: () => void;
}

interface NavItem {
  to:    string;
  label: string;
  icon:  IconType;
}

// =============================================================================
// Navigation Configuration
// =============================================================================

const NAV_ITEMS: NavItem[] = [
  { to: '/monitor', label: 'Field Monitoring',        icon: FaChartBar       },
  { to: '/predict', label: 'Prediction & Actions',    icon: FaChartLine      },
  { to: '/info',    label: 'Information Hub & Logs',  icon: FaHistory        },
  { to: '/guide',   label: 'Guide & Data Dictionary', icon: FaQuestionCircle },
];

// =============================================================================
// WhatsApp Support Button Sub-Component
// =============================================================================

const WhatsAppButton: React.FC = () => {
  const number  = '6285282601536';
  const message = 'Hello AgriSense Team, I found an operational issue on the field IoT system.';
  const url     = 'https://wa.me/' + number + '?text=' + encodeURIComponent(message);

  const btnClass = [
    'flex items-center justify-center gap-2',
    'rounded-lg bg-emerald-600 py-2',
    'text-[11px] font-black uppercase tracking-wider text-white',
    'shadow-md transition-all hover:scale-[1.02] hover:bg-emerald-500',
  ].join(' ');

  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className={btnClass}>
      <FaWhatsapp className="text-sm" />
      <span>Contact Tech Support</span>
    </a>
  );
};

// =============================================================================
// Main Sidebar Component
// =============================================================================

const Sidebar: React.FC<SidebarProps> = ({
  onLogout,
  isCollapsed,
  onToggleCollapse,
}) => {
  const location = useLocation();

  const asideClass = [
    'fixed bottom-0 left-0 top-0 z-40',
    'flex h-full flex-col justify-between',
    'border-r border-emerald-900/40 bg-[#0b2e24]',
    'p-4 text-slate-200 shadow-2xl',
    'antialiased font-sans transition-all duration-300',
    isCollapsed ? 'w-20' : 'w-64',
  ].join(' ');

  const getLinkClass = (isActive: boolean) => [
    'group flex items-center rounded-xl px-4 py-3',
    'text-xs font-bold transition-all duration-300',
    isCollapsed ? 'justify-center' : 'gap-3.5',
    isActive
      ? 'bg-white text-emerald-950 shadow-lg font-black scale-[1.02]'
      : 'text-emerald-200/70 hover:bg-emerald-900/40 hover:text-white',
  ].join(' ');

  const getIconClass = (isActive: boolean) => [
    'text-sm transition-transform duration-300 group-hover:scale-110',
    isActive ? 'text-emerald-800' : 'text-emerald-400/70',
  ].join(' ');

  return (
    <aside className={asideClass}>

      {/* Top Section */}
      <div className="space-y-6">

        {/* Logo */}
        <div className="flex items-center gap-3 border-b border-emerald-900/50 px-2 py-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#dfb288] text-[#0b2e24] text-lg font-black shadow-lg">
            🌱
          </div>
          {!isCollapsed && (
            <div className="min-w-0 animate-fadeIn">
              <h1 className="text-base font-black leading-tight tracking-tight text-white">
                AgriSense
              </h1>
              <p className="text-[10px] font-bold tracking-widest text-emerald-400/80 uppercase">
                SMART FARMING
              </p>
            </div>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1.5" aria-label="Main Navigation">
          {NAV_ITEMS.map(item => {
            const isActive = location.pathname === item.to;
            const Icon     = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                title={isCollapsed ? item.label : undefined}
                className={getLinkClass(isActive)}
              >
                <Icon className={getIconClass(isActive)} />
                {!isCollapsed && (
                  <span className="animate-fadeIn">{item.label}</span>
                )}
              </Link>
            );
          })}
        </nav>

      </div>

      {/* Bottom Section */}
      <div className="space-y-4">

        {/* WhatsApp Support Widget */}
        {!isCollapsed && (
          <div className="rounded-xl border border-emerald-800/60 bg-emerald-950/40 p-3.5 backdrop-blur-md animate-fadeIn">
            <div className="mb-2.5 flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-wider text-rose-400">
              <FaBug className="animate-pulse text-xs" />
              Facing Issues?
            </div>
            <WhatsAppButton />
          </div>
        )}

        {/* Institutional Badges */}
        {!isCollapsed && (
          <div className="flex items-center justify-center gap-4 rounded-xl border border-emerald-800/20 bg-white/[0.04] px-3 py-2.5 shadow-sm backdrop-blur-sm animate-fadeIn">
            <img
              src="/logo-pens.png"
              alt="PENS Official Branding"
              className="block h-7 w-auto object-contain brightness-110 contrast-125 filter"
              style={{ minWidth: '32px' }}
            />
            <div className="h-4 w-[1px] bg-emerald-800/40" />
            <img
              src="/logo-msect.png"
              alt="MSECT Official Branding"
              className="block h-6 w-auto object-contain brightness-110 contrast-125 filter"
              style={{ minWidth: '32px' }}
            />
          </div>
        )}

        {/* Utility Buttons */}
        <div className="space-y-2 border-t border-emerald-900/50 pt-3">
          <button
            onClick={onLogout}
            className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-rose-500/5 px-4 py-2.5 text-center text-xs font-black italic tracking-wide text-rose-300/80 transition-all hover:bg-rose-500/20 hover:text-rose-400"
          >
            <FaSignOutAlt className="text-sm text-rose-400/70" />
            {!isCollapsed && (
              <span className="animate-fadeIn">Exit System</span>
            )}
          </button>

          <button
            onClick={onToggleCollapse}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-900/60 px-4 py-2 text-[11px] font-bold text-emerald-400/40 transition-all hover:border-emerald-700 hover:text-emerald-400"
          >
            <FaChevronLeft
              className={['text-[10px] transition-transform duration-300', isCollapsed ? 'rotate-180' : ''].join(' ')}
            />
            {!isCollapsed && (
              <span className="animate-fadeIn">Collapse Menu</span>
            )}
          </button>
        </div>

      </div>

    </aside>
  );
};

export default Sidebar;
