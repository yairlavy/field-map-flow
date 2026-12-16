import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Home as HomeIcon, Smartphone, Globe, X, WifiOff, Save, FileSpreadsheet } from 'lucide-react';

export default function Install() {
  const navigate = useNavigate();
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showManual, setShowManual] = useState(false);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    // Already installed – skip directly to app
    if (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone) {
      navigate(createPageUrl('Home'), { replace: true });
      return;
    }

    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('appinstalled', () => {
      navigate(createPageUrl('Home'), { replace: true });
    });
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  async function handleInstall() {
    if (deferredPrompt) {
      setInstalling(true);
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      setInstalling(false);
      if (outcome === 'accepted') return; // appinstalled event will navigate
      setDeferredPrompt(null);
    } else {
      setShowManual(true);
    }
  }

  return (
    // Always the dark field palette: `dark` here re-scopes the tokens to this screen only.
    <div className="dark min-h-screen bg-background text-foreground flex flex-col justify-center px-6 py-10" dir="rtl">
      <div className="w-full max-w-sm mx-auto">
        <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center mb-6">
          <HomeIcon className="w-8 h-8 text-primary-foreground" strokeWidth={2.25} />
        </div>
        <h1 className="text-4xl font-bold tracking-tight leading-tight">מיפוי אוכלוסייה</h1>
        <p className="text-lg text-muted-foreground mt-2">איסוף נתוני שטח, בית אחרי בית, גם בלי קליטה.</p>

        <ul className="mt-8 mb-10 space-y-4">
          {[
            { Icon: WifiOff, text: 'עובד ללא חיבור לאינטרנט' },
            { Icon: Save, text: 'שמירה אוטומטית במכשיר' },
            { Icon: FileSpreadsheet, text: 'ייצוא ל-Excel, CSV ו-ZIP עם תמונות' },
          ].map(({ Icon, text }) => (
            <li key={text} className="flex items-center gap-3 text-base">
              <Icon className="w-5 h-5 text-primary flex-shrink-0" />
              {text}
            </li>
          ))}
        </ul>

        <div className="space-y-3">
          <button
            onClick={handleInstall}
            disabled={installing}
            className="w-full h-14 bg-primary text-primary-foreground rounded-2xl font-bold text-lg active:scale-[0.97] transition-transform duration-150 ease-out flex items-center justify-center gap-2.5 select-none disabled:opacity-60"
          >
            <Smartphone className="w-5 h-5" />
            {installing ? 'מתקין...' : 'התקן כאפליקציה'}
          </button>

          <button
            onClick={() => { sessionStorage.setItem('install-skipped', '1'); navigate(createPageUrl('Home')); }}
            className="w-full h-14 bg-secondary text-secondary-foreground rounded-2xl font-semibold text-base active:scale-[0.97] transition-transform duration-150 ease-out flex items-center justify-center gap-2.5 select-none"
          >
            <Globe className="w-5 h-5" />
            המשך בדפדפן
          </button>
        </div>
      </div>

      {/* Manual Install Modal */}
      {showManual && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-end justify-center px-4 pb-6">
          <div role="dialog" aria-modal="true" aria-label="כיצד להתקין" className="bg-card rounded-3xl p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-foreground">כיצד להתקין</h2>
              <button onClick={() => setShowManual(false)} aria-label="סגור" className="w-12 h-12 flex items-center justify-center rounded-xl bg-muted text-foreground">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="bg-muted rounded-2xl p-4">
                <p className="font-bold text-foreground mb-2">Android – Chrome</p>
                <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
                  <li>לחץ על ⋮ (תפריט) בפינה הימנית העליונה</li>
                  <li>בחר "הוסף לדף הבית" / "התקן אפליקציה"</li>
                  <li>אשר את ההתקנה</li>
                </ol>
              </div>
              <div className="bg-muted rounded-2xl p-4">
                <p className="font-bold text-foreground mb-2">iOS – Safari</p>
                <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
                  <li>לחץ על כפתור השיתוף (□↑) בתחתית</li>
                  <li>בחר "הוסף למסך הבית"</li>
                  <li>לחץ "הוסף"</li>
                </ol>
              </div>
            </div>

            <button
              onClick={() => { setShowManual(false); sessionStorage.setItem('install-skipped', '1'); navigate(createPageUrl('Home')); }}
              className="w-full h-14 mt-5 bg-primary text-primary-foreground rounded-2xl font-bold text-base active:scale-[0.97] transition-transform duration-150 ease-out"
            >
              המשך בדפדפן בינתיים
            </button>
          </div>
        </div>
      )}
    </div>
  );
}