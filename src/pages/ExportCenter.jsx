import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Download, FileSpreadsheet, Archive, CheckCircle, AlertCircle } from 'lucide-react';
import { createPageUrl } from '@/utils';
import { exportCSV, exportXLSX, exportZIP } from '../components/db/exportOps';
import { db } from '../components/db/database';
import StatusBar from '../components/ui/StatusBar';

export default function ExportCenter() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({ households: 0, people: 0 });
  const [exporting, setExporting] = useState(null); // 'csv' | 'xlsx' | 'zip'
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([db.households.count(), db.people.count()]).then(([h, p]) => setStats({ households: h, people: p }));
  }, []);

  async function runExport(type) {
    setExporting(type);
    setProgress(0);
    setResult(null);
    setError('');
    try {
      let filename;
      if (type === 'csv') {
        filename = await exportCSV();
        setResult({ filename, type: 'CSV' });
      } else if (type === 'xlsx') {
        filename = await exportXLSX();
        setResult({ filename, type: 'Excel (XLSX)' });
      } else if (type === 'zip') {
        const res = await exportZIP(setProgress);
        setResult({ filename: res.filename, type: 'ZIP Bundle', counts: res.counts });
      }
    } catch (e) {
      setError('שגיאה בייצוא: ' + e.message);
    }
    setExporting(null);
    setProgress(0);
  }

  const exportOptions = [
    {
      type: 'csv',
      icon: <Download className="w-6 h-6" />,
      title: 'ייצוא CSV',
      desc: 'נפתח ב-Excel, קובץ אחד עם כל האנשים',
    },
    {
      type: 'xlsx',
      icon: <FileSpreadsheet className="w-6 h-6" />,
      title: 'ייצוא Excel (XLSX)',
      desc: 'קובץ Excel עם 3 גליונות: אנשים, בתים, סיכום',
    },
    {
      type: 'zip',
      icon: <Archive className="w-6 h-6" />,
      title: 'חבילת ZIP מלאה',
      desc: 'Excel + CSV + כל התמונות + manifest.json',
    },
  ];

  return (
    <div className="min-h-screen bg-background" dir="rtl">
      <div className="bg-card px-4 pb-5 border-b border-border page-header">
        <div className="flex items-center justify-between mb-4">
          <button onClick={() => navigate(createPageUrl('Home'))} aria-label="חזרה" className="w-12 h-12 flex items-center justify-center rounded-xl bg-muted text-foreground select-none active:scale-[0.97] transition-transform duration-150 ease-out">
            <ArrowRight className="w-6 h-6" />
          </button>
          <h1 className="text-lg font-bold text-foreground">מרכז ייצוא</h1>
          <StatusBar />
        </div>

        {/* Stats */}
        <div className="flex gap-3">
          <div className="flex-1 bg-background rounded-2xl p-3 text-center">
            <p className="text-3xl font-bold tabular-nums text-foreground">{stats.households}</p>
            <p className="text-sm text-muted-foreground mt-0.5">בתים</p>
          </div>
          <div className="flex-1 bg-background rounded-2xl p-3 text-center">
            <p className="text-3xl font-bold tabular-nums text-foreground">{stats.people}</p>
            <p className="text-sm text-muted-foreground mt-0.5">אנשים</p>
          </div>
        </div>
      </div>

      <div className="px-4 py-5 space-y-4">
        {exportOptions.map(opt => (
          <button
            key={opt.type}
            onClick={() => runExport(opt.type)}
            disabled={!!exporting}
            className="w-full min-h-[84px] bg-card rounded-2xl p-4 border border-border text-right active:scale-[0.97] active:bg-muted transition-transform duration-150 ease-out disabled:opacity-60"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-muted rounded-2xl flex items-center justify-center text-foreground flex-shrink-0">
                {exporting === opt.type ? (
                  <div className="w-5 h-5 border-2 border-foreground/25 border-t-foreground rounded-full animate-spin" />
                ) : opt.icon}
              </div>
              <div className="flex-1">
                <p className="text-base font-bold text-foreground">{opt.title}</p>
                <p className="text-sm text-muted-foreground mt-0.5">{opt.desc}</p>
              </div>
            </div>
            {exporting === opt.type && opt.type === 'zip' && progress > 0 && (
              <div className="mt-3">
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div className="h-full bg-primary rounded-full origin-right transition-transform [transition-duration:420ms] ease-out" style={{ transform: `scaleX(${progress / 100})` }} />
                </div>
                <p className="text-sm text-muted-foreground mt-1 tabular-nums">{progress}%</p>
              </div>
            )}
          </button>
        ))}

        {result && (
          <div role="status" className="bg-ok/10 border border-ok/30 rounded-2xl p-4">
            <div className="flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-ok flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-foreground">הייצוא הצליח</p>
                <p className="text-sm text-foreground mt-1 break-all">קובץ: {result.filename}</p>
                {result.counts && (
                  <p className="text-sm text-muted-foreground mt-1 tabular-nums">
                    {result.counts.households} בתים · {result.counts.people} אנשים · {result.counts.photos} תמונות
                  </p>
                )}
                <p className="text-sm text-muted-foreground mt-1">הקובץ ירד לתיקיית ההורדות</p>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div role="alert" className="bg-destructive/10 border border-destructive/30 rounded-2xl p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-foreground">שגיאה בייצוא</p>
                <p className="text-sm text-destructive mt-1">{error}</p>
              </div>
            </div>
          </div>
        )}

        <div className="bg-muted rounded-2xl p-4 text-sm text-foreground">
          <p className="font-semibold mb-1">עובד גם בלי אינטרנט</p>
          <p className="text-sm text-muted-foreground">הייצוא נוצר מהנתונים המקומיים בלבד ואינו דורש חיבור לאינטרנט. הקבצים ירדו ישירות למכשיר.</p>
        </div>
      </div>
    </div>
  );
}