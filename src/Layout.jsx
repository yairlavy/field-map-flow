import React, { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
import { Home as HomeIcon, Download, Settings } from 'lucide-react';
import { createPageUrl } from '@/utils';

// Sync dark mode with system preference
function useSystemTheme() {
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = (dark) => document.documentElement.classList.toggle('dark', dark);
    apply(mq.matches);
    mq.addEventListener('change', e => apply(e.matches));
    return () => mq.removeEventListener('change', () => {});
  }, []);
}

const TAB_PAGES = ['Home', 'ExportCenter', 'Settings'];

const tabs = [
  { page: 'Home', icon: HomeIcon, label: 'בית' },
  { page: 'ExportCenter', icon: Download, label: 'ייצוא' },
  { page: 'Settings', icon: Settings, label: 'הגדרות' },
];

// House motion: one ease, 160/220/420ms. RTL: forward travels from the left.
const EASE = [0.22, 1, 0.36, 1];
const pageVariants = {
  initial: { opacity: 0, x: -16 },
  animate: { opacity: 1, x: 0, transition: { duration: 0.22, ease: EASE } },
  exit: { opacity: 0, x: 16, transition: { duration: 0.16, ease: EASE } },
};

export default function Layout({ children, currentPageName }) {
  useSystemTheme();
  const navigate = useNavigate();
  const location = useLocation();

  // Redirect to Install screen on first visit (unless already installed as PWA)
  useEffect(() => {
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
    const skipped = sessionStorage.getItem('install-skipped');
    if (!isStandalone && !skipped && currentPageName !== 'Install') {
      navigate(createPageUrl('Install'), { replace: true });
    }
  }, []);

  const isTabPage = TAB_PAGES.includes(currentPageName);

  return (
    <MotionConfig reducedMotion="user">
    <div
      className="max-w-md mx-auto min-h-screen bg-background relative overflow-hidden flex flex-col"
      dir="rtl"
      style={{ paddingBottom: isTabPage ? 'calc(72px + env(safe-area-inset-bottom))' : 'env(safe-area-inset-bottom)' }}
    >
      <style>{`
        * { -webkit-tap-highlight-color: transparent; }
        input[type=number]::-webkit-inner-spin-button,
        input[type=number]::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
        .page-header { padding-top: calc(1rem + env(safe-area-inset-top)); }
      `}</style>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={location.pathname + location.search}
          variants={pageVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          className="flex-1"
        >
          {children}
        </motion.div>
      </AnimatePresence>

      {/* Bottom Tab Bar */}
      {isTabPage && (
        <div
          className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-card border-t border-border flex select-none z-50"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          {tabs.map(({ page, icon: Icon, label }) => {
            const active = currentPageName === page;
            return (
              <button
                key={page}
                onClick={() => navigate(createPageUrl(page))}
                aria-current={active ? 'page' : undefined}
                className={`relative flex-1 min-h-14 flex flex-col items-center justify-center gap-1 transition-colors duration-150 ease-out select-none ${
                  active ? 'text-foreground' : 'text-muted-foreground'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="tab-indicator"
                    className="absolute top-0 h-1 w-10 rounded-b-full bg-primary"
                    transition={{ type: 'spring', stiffness: 380, damping: 34, mass: 0.7 }}
                  />
                )}
                <Icon className="w-6 h-6" strokeWidth={active ? 2.25 : 1.75} />
                <span className={`text-xs ${active ? 'font-semibold' : 'font-medium'}`}>{label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
    </MotionConfig>
  );
}