import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, MapPin, Save } from 'lucide-react';
import { createPageUrl } from '@/utils';
import { getHousehold, updateHousehold, getHouseholdByNumber } from '../components/db/householdOps';
import StatusBar from '../components/ui/StatusBar';

export default function EditHousehold() {
  const navigate = useNavigate();
  // Read once: during the exit animation the address already belongs to the next page
  const [params] = useState(() => new URLSearchParams(window.location.search));
  const householdId = params.get('id');

  const [form, setForm] = useState({ houseNumber: '', area: '', address: '', gpsLat: '', gpsLng: '', notes: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [gpsLoading, setGpsLoading] = useState(false);

  useEffect(() => {
    if (householdId) {
      getHousehold(householdId).then(h => {
        if (h) setForm({ houseNumber: h.houseNumber, area: h.area || '', address: h.address || '', gpsLat: h.gpsLat || '', gpsLng: h.gpsLng || '', notes: h.notes || '' });
      });
    }
  }, [householdId]);

  function set(field, val) { setForm(prev => ({ ...prev, [field]: val })); setError(''); }

  function captureGPS() {
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      pos => { set('gpsLat', pos.coords.latitude); set('gpsLng', pos.coords.longitude); setGpsLoading(false); },
      () => { setError('לא ניתן לקבל מיקום GPS'); setGpsLoading(false); }
    );
  }

  async function handleSave() {
    if (!form.houseNumber.trim()) { setError('מספר בית נדרש'); return; }
    setSaving(true);
    if (householdId) {
      const original = await getHousehold(householdId);
      if (original.houseNumber !== form.houseNumber.trim()) {
        const existing = await getHouseholdByNumber(form.houseNumber.trim());
        if (existing) { setError('מספר בית זה כבר קיים'); setSaving(false); return; }
      }
      await updateHousehold(householdId, {
        houseNumber: String(form.houseNumber.trim()),
        area: form.area, address: form.address,
        gpsLat: form.gpsLat || null, gpsLng: form.gpsLng || null, notes: form.notes,
      });
      navigate(createPageUrl(`HouseholdDetail?id=${householdId}`));
    }
  }

  return (
    <div className="min-h-screen bg-background" dir="rtl">
      <div className="bg-card px-4 pb-5 border-b border-border page-header">
        <div className="flex items-center justify-between mb-4">
          <button onClick={() => navigate(-1)} aria-label="חזרה" className="w-12 h-12 flex items-center justify-center rounded-xl bg-muted text-foreground select-none active:scale-[0.97] transition-transform duration-150 ease-out">
            <ArrowRight className="w-6 h-6" />
          </button>
          <h1 className="text-lg font-bold text-foreground">עריכת בית</h1>
          <StatusBar />
        </div>
      </div>

      <div className="px-4 py-6 space-y-4">
        <div>
          <label htmlFor="h-number" className="block text-sm font-semibold text-foreground mb-1.5">מספר בית *</label>
          <input id="h-number" type="text" inputMode="numeric" value={form.houseNumber} onChange={e => set('houseNumber', e.target.value)} className="w-full h-12 px-4 bg-card border border-input rounded-xl text-base text-foreground placeholder:text-muted-foreground outline-none focus:border-foreground focus:ring-1 focus:ring-ring transition-colors duration-150 ease-out h-14 text-xl font-bold tabular-nums" placeholder="מספר בית" />
        </div>
        <div>
          <label htmlFor="h-area" className="block text-sm font-semibold text-foreground mb-1.5">אזור / שכונה</label>
          <input id="h-area" type="text" value={form.area} onChange={e => set('area', e.target.value)} className="w-full h-12 px-4 bg-card border border-input rounded-xl text-base text-foreground placeholder:text-muted-foreground outline-none focus:border-foreground focus:ring-1 focus:ring-ring transition-colors duration-150 ease-out" placeholder="שם האזור" />
        </div>
        <div>
          <label htmlFor="h-address" className="block text-sm font-semibold text-foreground mb-1.5">כתובת</label>
          <input id="h-address" type="text" value={form.address} onChange={e => set('address', e.target.value)} className="w-full h-12 px-4 bg-card border border-input rounded-xl text-base text-foreground placeholder:text-muted-foreground outline-none focus:border-foreground focus:ring-1 focus:ring-ring transition-colors duration-150 ease-out" placeholder="כתובת מלאה" />
        </div>
        <div>
          <p className="block text-sm font-semibold text-foreground mb-1.5">מיקום GPS</p>
          <div className="flex gap-3">
            <input type="text" value={form.gpsLat} readOnly aria-label="קו רוחב" className="flex-1 min-w-0 h-12 px-3 bg-muted border border-border rounded-xl text-foreground text-sm tabular-nums" dir="ltr" placeholder="קו רוחב" />
            <input type="text" value={form.gpsLng} readOnly aria-label="קו אורך" className="flex-1 min-w-0 h-12 px-3 bg-muted border border-border rounded-xl text-foreground text-sm tabular-nums" dir="ltr" placeholder="קו אורך" />
            <button onClick={captureGPS} disabled={gpsLoading} className="h-12 px-4 bg-foreground text-background rounded-xl font-semibold text-base active:scale-[0.97] transition-transform duration-150 ease-out flex items-center gap-1.5 select-none disabled:opacity-60">
              <MapPin className="w-5 h-5" />
              {gpsLoading ? '...' : 'לכוד'}
            </button>
          </div>
        </div>
        <div>
          <label htmlFor="h-notes" className="block text-sm font-semibold text-foreground mb-1.5">הערות</label>
          <textarea id="h-notes" value={form.notes} onChange={e => set('notes', e.target.value)} rows={3} className="w-full px-4 py-3 bg-card border border-input rounded-xl text-base text-foreground placeholder:text-muted-foreground outline-none focus:border-foreground focus:ring-1 focus:ring-ring resize-none" placeholder="הערות נוספות..." />
        </div>

        {error && <div role="alert" className="p-3 bg-destructive/10 rounded-xl text-destructive text-sm font-semibold">{error}</div>}

        <button onClick={handleSave} disabled={saving} className="w-full h-14 bg-primary text-primary-foreground rounded-2xl font-bold text-lg active:scale-[0.97] transition-transform duration-150 ease-out disabled:opacity-60 flex items-center justify-center gap-2 select-none">
          <Save className="w-5 h-5" />
          {saving ? 'שומר...' : 'שמור שינויים'}
        </button>
      </div>
    </div>
  );
}