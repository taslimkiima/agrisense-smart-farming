/**
 * @file App.tsx
 * @brief Core Routing and Application Shell with Session Guard Rails
 * @description Manages application-level routing, authentication session
 *              state, and the protected layout wrapper that houses the
 *              sidebar navigation and main content area.
 * Project : Smart Farming Monitoring and Control System
 * Version : 1.8
 */

import React, { useState } from 'react';
import {
  BrowserRouter as Router,
  Routes, Route, Navigate,
} from 'react-router-dom';
import MonitorPage    from './pages/MonitorPage';
import PredictionPage from './pages/PredictionPage';
import LandingPage    from './pages/LandingPage';
import GuidePage      from './pages/GuidePage';
import InfoPage       from './pages/InfoPage';
import Sidebar        from './layout/Sidebar';

// =============================================================================
// Constants
// =============================================================================

const SESSION_KEY = 'smartfarm_session';

// =============================================================================
// Root Application Component
// =============================================================================

const App: React.FC = () => {
  const [isAuthed, setIsAuthed] = useState<boolean>(
    () => sessionStorage.getItem(SESSION_KEY) === 'true'
  );

  const handleLoginSuccess = () => {
    sessionStorage.setItem(SESSION_KEY, 'true');
    setIsAuthed(true);
  };

  const handleLogout = () => {
    sessionStorage.removeItem(SESSION_KEY);
    setIsAuthed(false);
  };

  return (
    <Router>
      <Routes>
        <Route
          path="/"
          element={
            isAuthed
              ? <Navigate to="/monitor" />
              : <LandingPage onLoginSuccess={handleLoginSuccess} />
          }
        />
        <Route
          path="*"
          element={
            isAuthed
              ? <ProtectedLayout onLogout={handleLogout} />
              : <Navigate to="/" />
          }
        />
      </Routes>
    </Router>
  );
};

// =============================================================================
// Protected Layout Component
// =============================================================================

const ProtectedLayout: React.FC<{ onLogout: () => void }> = ({ onLogout }) => {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar
        onLogout={onLogout}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(prev => !prev)}
      />
      <main className={`flex-1 min-w-0 transition-all duration-300 ${
        isSidebarCollapsed ? 'pl-20' : 'pl-64'
      }`}>
        <Routes>
          <Route path="/monitor" element={<MonitorPage    />} />
          <Route path="/predict" element={<PredictionPage />} />
          <Route path="/info"    element={<InfoPage       />} />
          <Route path="/guide"   element={<GuidePage      />} />
          <Route path="*"        element={<Navigate to="/monitor" />} />
        </Routes>
      </main>
    </div>
  );
};

export default App;