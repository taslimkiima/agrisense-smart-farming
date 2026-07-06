/**
 * @file LandingPage.tsx
 * @brief High-Standard Landing and Authentication Page for AgriSense Dashboard
 * ---------------------------------------------------------------------
 * Standard     : Production Grade UI/UX, Balanced Layout
 * Components   : Integrated Password Toggle, Glassmorphism Cards, Clean Tailwind
 */

import React, { useState } from 'react';
import { FaSeedling, FaArrowRight, FaUser, FaLock, FaLeaf, FaEye, FaEyeSlash } from 'react-icons/fa';

interface LandingPageProps {
  onLoginSuccess: () => void;
}

const MOCK_USER = 'admin';
const MOCK_PASS = 'admin123';

const LandingPage: React.FC<LandingPageProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    // Smooth micro-loading simulation for responsive and professional UX
    setTimeout(() => {
      if (username === MOCK_USER && password === MOCK_PASS) {
        onLoginSuccess();
      } else {
        setError('Invalid username or password. Use demo: admin / admin123');
        setIsLoading(false);
      }
    }, 60); // Responsive micro delay
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 p-4 antialiased selection:bg-emerald-500 selection:text-white sm:p-6 md:p-8">
      <div className="relative flex w-full max-w-5xl overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-2xl transition-all duration-300 md:rounded-3xl">
        
        {/* LEFT PANEL: Visual & Branding (Hidden on mobile devices) */}
        <div
          className="group relative hidden md:flex md:w-1/2 flex-col justify-between p-12 text-white"
          style={{
            backgroundImage: `linear-gradient(165deg, rgba(11,37,26,0.92), rgba(27,67,50,0.82)), url('/image_background_landing.jpg')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          {/* Top Branding Section */}
          <div className="relative z-10">
            <div className="mb-8 inline-flex h-12 w-12 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/20 text-emerald-400 shadow-inner backdrop-blur-md transition-transform duration-300 group-hover:scale-105">
              <FaSeedling className="text-2xl" aria-hidden="true" />
            </div>
            <h1 className="mb-4 bg-gradient-to-r from-white to-emerald-200 bg-clip-text text-4xl font-bold tracking-tight text-transparent">
              AgriSense
            </h1>
            <p className="text-sm font-normal leading-relaxed text-slate-300/90 md:text-base">
              IoT and machine learning-based framework platform for land monitoring and prediction tailored for precision agriculture — currently trialed on chili crop cultivation.
            </p>
          </div>

          {/* Bottom Value Props Features */}
          <div className="relative z-10 space-y-4 border-t border-white/10 pt-6">
            <div className="flex items-center gap-3.5 text-sm text-slate-300 transition-colors hover:text-white">
              <div className="flex h-6 w-6 items-center justify-center rounded-full border border-emerald-500/20 bg-emerald-500/10 text-emerald-400">
                <FaLeaf className="text-xs" aria-hidden="true" />
              </div>
              <span className="font-medium">Monitor two plant plots in real-time</span>
            </div>
            <div className="flex items-center gap-3.5 text-sm text-slate-300 transition-colors hover:text-white">
              <div className="flex h-6 w-6 items-center justify-center rounded-full border border-emerald-500/20 bg-emerald-500/10 text-emerald-400">
                <FaLeaf className="text-xs" aria-hidden="true" />
              </div>
              <span className="font-medium">4-hour early warning notification before soil completely dries out</span>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: Login Form Workspace Section */}
        <div className="w-full flex flex-col justify-center bg-white p-8 sm:p-12 md:w-1/2 lg:p-16">
          <div className="mb-8">
            <h2 className="mb-1.5 text-2xl font-bold tracking-tight text-slate-800">
              System Authorization
            </h2>
            <p className="text-sm text-slate-500">
              Manage and monitor your land ecosystem parameters
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            {/* Input Username */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600" htmlFor="username">
                Username
              </label>
              <div className="group relative">
                <FaUser className="absolute left-3.5 top-1/2 text-sm -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-emerald-500" aria-hidden="true" />
                <input
                  type="text"
                  id="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username identifier"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-slate-800 placeholder:text-slate-400 transition-all duration-200 focus:bg-white focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:opacity-60"
                  required
                  disabled={isLoading}
                />
              </div>
            </div>

            {/* Input Password */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600" htmlFor="password">
                Password
              </label>
              <div className="group relative">
                <FaLock className="absolute left-3.5 top-1/2 text-sm -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-emerald-500" aria-hidden="true" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter access password"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-11 text-slate-800 placeholder:text-slate-400 transition-all duration-200 focus:bg-white focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:opacity-60"
                  required
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password context string" : "Show password context string"}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition-colors hover:text-slate-600 focus:outline-none"
                  tabIndex={-1}
                >
                  {showPassword ? <FaEyeSlash className="text-sm" aria-hidden="true" /> : <FaEye className="text-sm" aria-hidden="true" />}
                </button>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div role="alert" className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-600">
                {error}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-emerald-600 px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-emerald-600/10 transition-all duration-200 hover:bg-emerald-700 hover:shadow-lg hover:shadow-emerald-600/20 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-70"
            >
              {isLoading ? 'Validating security credentials...' : 'Login and begin monitoring'}
              {!isLoading && <FaArrowRight className="text-xs" aria-hidden="true" />}
            </button>
          </form>

          {/* Info Badge Akun Demo */}
          <div className="mt-8 border-t border-slate-100 pt-6 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-500">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              Demo Access Credentials: <code className="rounded border bg-white px-1 py-0.5 font-mono text-slate-700">admin</code> / <code className="rounded border bg-white px-1 py-0.5 font-mono text-slate-700">admin123</code>
            </span>
          </div>
        </div>
      </div>

      {/* FOOTER: Direct Resolution of Institutional Asset Logos */}
      <div className="mt-6 flex w-full max-w-5xl items-center justify-center gap-6 rounded-xl border border-white/40 bg-white/80 p-4 shadow-sm backdrop-blur-md md:rounded-2xl">
        <img src="/logo-pens.png" alt="PENS Logo Asset Reference" className="h-7 w-auto object-contain" />
        <div className="h-5 w-[1px] bg-slate-300" aria-hidden="true" />
        <img src="/logo-msect.png" alt="MSECT Logo Asset Reference" className="h-6 w-auto object-contain" />
      </div>
    </div>
  );
};

export default LandingPage;