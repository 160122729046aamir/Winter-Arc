import React, { useState, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { CloudOff } from 'lucide-react';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { TimerProvider } from './context/TimerContext';
import ProgressGate, { FullScreenMessage } from './components/common/ProgressGate';
import Navbar from './components/common/Navbar';
import Sidebar from './components/common/Sidebar';
import ErrorBoundary from './components/common/ErrorBoundary';
import PageLoader from './components/common/PageLoader';

// Code-split pages for high-speed initial page loads & deployment optimization
const Dashboard = lazy(() => import('./pages/Dashboard'));
const RoadmapPage = lazy(() => import('./pages/RoadmapPage'));
const DailyPlannerPage = lazy(() => import('./pages/DailyPlannerPage'));
const WeeklySprintsPage = lazy(() => import('./pages/WeeklySprintsPage'));
const ProjectsPage = lazy(() => import('./pages/ProjectsPage'));
const PlaylistsPage = lazy(() => import('./pages/PlaylistsPage'));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'));
const StudyTimerPage = lazy(() => import('./pages/StudyTimerPage'));
const NotesRevisionPage = lazy(() => import('./pages/NotesRevisionPage'));
const AchievementsPage = lazy(() => import('./pages/AchievementsPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const AuthPage = lazy(() => import('./pages/AuthPage'));

// Opacity + small lift only. No filter, and transform resolves to `none` when settled,
// so `fixed` modals inside pages keep the viewport as their containing block.
const pageVariants = {
  initial: { opacity: 0, y: 12 },
  enter: {
    opacity: 1, y: 0,
    transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] },
  },
  exit: {
    opacity: 0, y: -6,
    transition: { duration: 0.16, ease: [0.4, 0, 1, 1] },
  },
};

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait" initial={false} onExitComplete={() => window.scrollTo(0, 0)}>
      <motion.div
        key={location.pathname}
        variants={pageVariants}
        initial="initial"
        animate="enter"
        exit="exit"
        className="page-stagger"
      >
        <Suspense fallback={<PageLoader />}>
          <Routes location={location}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/plan" element={<RoadmapPage />} />
            <Route path="/daily-planner" element={<DailyPlannerPage />} />
            <Route path="/sprints" element={<WeeklySprintsPage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/playlists" element={<PlaylistsPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/timer" element={<StudyTimerPage />} />
            <Route path="/notes" element={<NotesRevisionPage />} />
            <Route path="/achievements" element={<AchievementsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/login" element={<Navigate to="/" replace />} />
            <Route path="/signup" element={<Navigate to="/" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </motion.div>
    </AnimatePresence>
  );
}

function AppLayout() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen text-slate-100 flex flex-col font-sans transition-colors duration-300 relative">
      {/* Ambient Apple Liquid Glass Multi-Glow Background */}
      <div className="apple-liquid-bg" />
      <div className="aurora" aria-hidden="true">
        <div className="aurora-blob b1" />
        <div className="aurora-blob b2" />
        <div className="aurora-blob b3" />
        <div className="aurora-blob b4" />
      </div>

      {/* Floating Vision-style Top Navigation */}
      <Navbar
        isMobileMenuOpen={isMobileMenuOpen}
        onMobileMenuToggle={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
      />

      <div className="flex flex-1">
        {/* Floating Apple Liquid Glass Sidebar */}
        <Sidebar
          isOpen={isMobileMenuOpen}
          onClose={() => setIsMobileMenuOpen(false)}
        />

        {/* Main Content Area */}
        <main className="flex-1 lg:pl-72 min-w-0 flex flex-col justify-between transition-all duration-300">
          <div className="p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
            <AnimatedRoutes />
          </div>

          {/* Liquid Glass Footer */}
          <footer className="border-t border-white/[0.06] glass-ultra py-4 px-6 text-center text-xs text-slate-500 font-mono mt-auto">
            <p>
              Winter Arc – Backend Engineering with Java &amp; Spring Boot
            </p>
          </footer>
        </main>
      </div>
    </div>
  );
}

// Logged out → only Login / Signup. Logged in → load progress from the account, then the app.
function Root() {
  const { status, error, retry } = useAuth();

  if (status === 'loading') return <FullScreenMessage title="Loading…" />;

  if (status === 'error') {
    return (
      <FullScreenMessage icon={CloudOff} spin={false} title="Can't reach the server" text={error}>
        <button onClick={retry} className="mt-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold">
          Try again
        </button>
      </FullScreenMessage>
    );
  }

  if (status === 'guest') {
    return (
      <Suspense fallback={<FullScreenMessage title="Loading…" />}>
        <Routes>
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/signup" element={<AuthPage mode="signup" />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </Suspense>
    );
  }

  return (
    <ProgressGate>
      <TimerProvider>
        <AppLayout />
      </TimerProvider>
    </ProgressGate>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <BrowserRouter>
          <MotionConfig reducedMotion="user">
            <AuthProvider>
              <Root />
            </AuthProvider>
          </MotionConfig>
        </BrowserRouter>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
