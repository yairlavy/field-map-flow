import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Smartphone, Trash2, AlertTriangle, Check } from 'lucide-react';
import { getSetting, setSetting } from '../components/db/database';
import { db } from '../components/db/database';
import ConfirmDialog from '../components/census/ConfirmDialog';
import StatusBar from '../components/ui/StatusBar';

export default function Settings() {
  const navigate = useNavigate();
  const [deviceId, setDeviceId] = useState('');
  const [quality, setQuality] = useState('medium');
  const [dupWarn, setDupWarn] = useState(true);
  const [stats, setStats] = useState({ households: 0, people: 0 });
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showClearStep2, setShowClearStep2] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    Promise.all([
      getSetting('deviceId'),
      getSetting('cameraQuality'),
      getSetting('dupWarnEnabled'),
      db.households.count(),
      db.people.count(),
    ]).then(([id, q, dup, h, p]) => {
      setDeviceId(id || '');
      setQuality(q || 'medium');
      setDupWarn(dup !== false);
      setStats({ households: h, people: p });
    });
  }, []);

  async function save() {
    await setSetting('cameraQuality', quality);
    await setSetting('dupWarnEnabled', dupWarn);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  async function clearAllData() {
    await db.households.clear();
    await db.people.clear();
    await db.photosStore.clear();
    await db.drafts.clear();
    setStats({ households: 0, people: 0 });
    setShowClearStep2(false);
  }

  return (
    <div className="min-h-screen bg-background" dir="rtl">
      <div className="bg-card px-4 pb-5 border-b border-border page-header">
        <div className="flex items-center justify-between">
          <button onClick={() => navigate(-1)} aria-label="חזרה" className="w-12 h-12 flex items-center justify-center rounded-xl bg-muted text-foreground select-none active:scale-[0.97] transition-transform duration-150 ease-out">
            <ArrowRight className="w-6 h-6" />
          </button>
          <h1 className="text-lg font-bold text-foreground">הגדרות</h1>
          <StatusBar />
        </div>
      </div>

      <div className="px-4 py-5 space-y-4">
        {/* Device Info */}
        <div className="bg-card rounded-2xl p-4 border border-border">
          <div className="flex items-center gap-3 mb-3">
            <Smartphone className="w-5 h-5 text-muted-foreground" />
            <h2 className="font-semibold text-foreground">מזהה מכשיר</h2>
          </div>
          <div className="bg-background rounded-xl px-4 py-3 font-mono text-sm text-foreground break-all" dir="ltr">{deviceId}</div>
          <p className="text-sm text-muted-foreground mt-2">מזהה ייחודי למכשיר זה, נכלל בכל ייצוא</p>
        </div>

        {/* Stats */}
        <div className="bg-card rounded-2xl p-4 border border-border">
          <h2 className="font-semibold text-foreground mb-3">נתונים מקומיים</h2>
          <div className="flex gap-4">
            <div className="flex-1 bg-background rounded-xl p-3 text-center">
              <p className="text-3xl font-bold tabular-nums text-foreground">{stats.households}</p>
              <p className="text-sm text-muted-foreground">בתים</p>
            </div>
            <div className="flex-1 bg-background rounded-xl p-3 text-center">
              <p className="text-3xl font-bold tabular-nums text-foreground">{stats.people}</p>
              <p className="text-sm text-muted-foreground">אנשים</p>
            </div>
          </div>
        </div>

        {/* Camera Quality */}
        <div className="bg-card rounded-2xl p-4 border border-border">
          <h2 className="font-semibold text-foreground mb-3">איכות מצלמה</h2>
          <div className="flex gap-2">
            {[{ v: 'low', l: 'נמוך' }, { v: 'medium', l: 'בינוני' }, { v: 'high', l: 'גבוה' }].map(opt => (
              <button key={opt.v} onClick={() => setQuality(opt.v)} aria-pressed={quality === opt.v} className={`flex-1 h-12 rounded-xl text-base font-medium transition-colors duration-150 ease-out active:scale-[0.97] ${quality === opt.v ? 'bg-foreground text-background' : 'bg-muted text-foreground'}`}>
                {opt.l}
              </button>
            ))}
          </div>
          <p className="text-sm text-muted-foreground mt-2">איכות נמוכה יותר = פחות שטח אחסון</p>
        </div>

        {/* Duplicate Warning */}
        <div className="bg-card rounded-2xl p-4 border border-border">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-foreground">אזהרת כפיל</h2>
              <p className="text-sm text-muted-foreground mt-0.5">התרה על שם זהה באותו בית</p>
            </div>
            <button role="switch" aria-checked={dupWarn} aria-label="אזהרת כפיל" onClick={() => setDupWarn(!dupWarn)} className="h-12 w-16 flex items-center justify-center flex-shrink-0">
              <span className={`relative w-12 h-7 rounded-full transition-colors duration-150 ease-out ${dupWarn ? 'bg-ok' : 'bg-input'}`}>
                {/* RTL: off sits at the start (right), on travels left */}
                <span className={`absolute top-0.5 right-0.5 w-6 h-6 bg-card rounded-full transition-transform duration-150 ease-out ${dupWarn ? '-translate-x-5' : 'translate-x-0'}`} />
              </span>
            </button>
          </div>
        </div>

        {/* App Info */}
        <div className="bg-card rounded-2xl p-4 border border-border">
          <h2 className="font-semibold text-foreground mb-2">אפליקציה</h2>
          <div className="space-y-1 text-sm text-muted-foreground">
            <p>גרסה: 1.0.0</p>
            <p>שפה: עברית (RTL)</p>
            <p>אחסון: מקומי בלבד (Offline-First)</p>
          </div>
        </div>

        {/* Save Button */}
        <button onClick={save} className="w-full h-14 bg-primary text-primary-foreground rounded-2xl font-bold text-lg active:scale-[0.97] transition-transform duration-150 ease-out flex items-center justify-center gap-2">
          {saved ? <><Check className="w-5 h-5" strokeWidth={2.5} />נשמר</> : 'שמור הגדרות'}
        </button>

        {/* Danger Zone */}
        <div className="bg-destructive/10 border border-destructive/30 rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="w-5 h-5 text-destructive" />
            <h2 className="font-semibold text-foreground">אזור מסוכן</h2>
          </div>
          <button
            onClick={() => setShowClearConfirm(true)}
            className="w-full h-12 bg-destructive text-destructive-foreground rounded-xl font-semibold text-base active:scale-[0.97] transition-transform duration-150 ease-out flex items-center justify-center gap-2"
          >
            <Trash2 className="w-5 h-5" />
            מחק את כל הנתונים
          </button>
          <p className="text-sm text-destructive mt-2 text-center">פעולה זו בלתי הפיכה! ייצא נתונים לפני מחיקה.</p>
        </div>
      </div>

      {showClearConfirm && !showClearStep2 && (
        <ConfirmDialog
          title="מחק את כל הנתונים"
          message={`האם למחוק את כל ${stats.households} הבתים ו-${stats.people} האנשים? לא ניתן לשחזר.`}
          confirmLabel="כן, מחק הכל"
          onConfirm={() => { setShowClearConfirm(false); setShowClearStep2(true); }}
          onCancel={() => setShowClearConfirm(false)}
        />
      )}
      {showClearStep2 && (
        <ConfirmDialog
          title="אישור סופי"
          message="כל הנתונים ימחקו לצמיתות. אין דרך חזרה. אתה בטוח?"
          confirmLabel="מחק לצמיתות"
          onConfirm={clearAllData}
          onCancel={() => setShowClearStep2(false)}
        />
      )}
    </div>
  );
}