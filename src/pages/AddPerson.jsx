import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Save, UserPlus, ToggleLeft, ToggleRight, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { createPageUrl } from '@/utils';
import { createPerson, updatePerson, checkDuplicate } from '../components/db/peopleOps';
import { db, saveDraft, getDraft, clearDraft, getPhoto } from '../components/db/database';
import { getHousehold } from '../components/db/householdOps';
import PhotoCapture from '../components/census/PhotoCapture';
import ConfirmDialog from '../components/census/ConfirmDialog';
import StatusBar from '../components/ui/StatusBar';

const DRAFT_KEY = 'addPersonDraft';
const EASE = [0.22, 1, 0.36, 1];
const fieldCls = 'w-full h-12 px-4 bg-background border border-input rounded-xl text-base text-foreground placeholder:text-muted-foreground outline-none focus:border-foreground focus:ring-1 focus:ring-ring focus:bg-card transition-colors duration-150 ease-out';
const areaCls = 'w-full px-4 py-3 bg-background border border-input rounded-xl text-base text-foreground placeholder:text-muted-foreground outline-none focus:border-foreground focus:ring-1 focus:ring-ring focus:bg-card resize-none transition-colors duration-150 ease-out';
const chip = (on) => `min-h-12 px-4 rounded-xl text-base font-medium transition-colors duration-150 ease-out active:scale-[0.97] ${on ? 'bg-foreground text-background' : 'bg-muted text-foreground'}`;
const labelCls = 'block text-sm font-semibold text-foreground mb-1.5';

const emptyForm = {
  nameMode: 'simple', // 'simple' | 'quadruple'
  fullName: '',
  firstNameAr: '',
  fatherNameAr: '',
  grandfatherNameAr: '',
  familyNameAr: '',
  age: '',
  gender: 'unknown',
  phone: '',
  idNumber: '',
  status: 'resident',
  specialNeeds: '',
  notes: '',
  photoBase64: null,
};

function buildFullNameAr(form) {
  return [form.firstNameAr, form.fatherNameAr, form.grandfatherNameAr, form.familyNameAr]
    .map(s => s.trim())
    .filter(Boolean)
    .join(' ');
}

export default function AddPerson() {
  const navigate = useNavigate();
  // Read once: during the exit animation the address already belongs to the next page
  const [params] = useState(() => new URLSearchParams(window.location.search));
  const householdId = params.get('householdId');
  const personId = params.get('personId');
  const isEdit = !!personId;

  const [form, setForm] = useState({ ...emptyForm });
  const [household, setHousehold] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showDraftPrompt, setShowDraftPrompt] = useState(false);
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);
  const [dupWarning, setDupWarning] = useState(false);

  const isQuadruple = form.nameMode === 'quadruple';
  const previewName = isQuadruple ? buildFullNameAr(form) : form.fullName;

  useEffect(() => {
    // Opened without a household (typed URL, stale bookmark): nothing to add a person to
    if (!householdId) {
      navigate(createPageUrl('Home'), { replace: true });
      return;
    }
    getHousehold(householdId).then(setHousehold);
    if (isEdit) {
      loadPersonForEdit();
    } else {
      getDraft(DRAFT_KEY).then(draft => {
        if (draft && draft.householdId === householdId) setShowDraftPrompt(true);
      });
    }
  }, [householdId, personId]);

  async function loadPersonForEdit() {
    const person = await db.people.get(personId);
    if (person) {
      const photo = await getPhoto(personId);
      const hasQuadruple = !!(person.firstNameAr || person.fatherNameAr || person.grandfatherNameAr || person.familyNameAr);
      setForm({
        nameMode: hasQuadruple ? 'quadruple' : 'simple',
        fullName: person.fullName || '',
        firstNameAr: person.firstNameAr || '',
        fatherNameAr: person.fatherNameAr || '',
        grandfatherNameAr: person.grandfatherNameAr || '',
        familyNameAr: person.familyNameAr || '',
        age: person.age || '',
        gender: person.gender || 'unknown',
        phone: person.phone || '',
        idNumber: person.idNumber || '',
        status: person.status || 'resident',
        specialNeeds: person.specialNeeds || '',
        notes: person.notes || '',
        photoBase64: photo || null,
      });
    }
  }

  function set(field, val) {
    setForm(prev => {
      const next = { ...prev, [field]: val };
      if (!isEdit) saveDraft(DRAFT_KEY, { ...next, householdId });
      return next;
    });
    setError('');
  }

  function toggleMode() {
    set('nameMode', isQuadruple ? 'simple' : 'quadruple');
  }

  function validate() {
    if (isQuadruple) {
      const parts = [form.firstNameAr.trim(), form.fatherNameAr.trim(), form.grandfatherNameAr.trim(), form.familyNameAr.trim()];
      if (parts.some(p => !p)) {
        setError('Please fill all 4 name parts (First / Father / Grandfather / Family).');
        return false;
      }
    } else {
      if (!form.fullName.trim()) { setError('שם מלא נדרש'); return false; }
    }
    if (!form.photoBase64) { setError('תמונה נדרשת'); return false; }
    return true;
  }

  async function handleSave(andAddAnother = false) {
    if (!validate()) return;

    const resolvedFullName = isQuadruple ? buildFullNameAr(form) : form.fullName.trim();

    const isDup = await checkDuplicate(householdId, resolvedFullName, personId);
    if (isDup && !dupWarning) { setDupWarning(true); return; }
    setDupWarning(false);

    setSaving(true);
    const data = {
      ...form,
      fullName: resolvedFullName,
      fullNameAr: isQuadruple ? resolvedFullName : '',
      firstNameAr: isQuadruple ? form.firstNameAr.trim() : '',
      fatherNameAr: isQuadruple ? form.fatherNameAr.trim() : '',
      grandfatherNameAr: isQuadruple ? form.grandfatherNameAr.trim() : '',
      familyNameAr: isQuadruple ? form.familyNameAr.trim() : '',
      householdId,
    };

    if (isEdit) {
      await updatePerson(personId, data);
    } else {
      await createPerson(data);
    }
    await clearDraft(DRAFT_KEY);
    setSaving(false);

    if (andAddAnother) {
      setForm({ ...emptyForm });
    } else {
      navigate(createPageUrl(`HouseholdDetail?id=${householdId}`));
    }
  }

  function handleBack() {
    const hasData = form.fullName || form.firstNameAr || form.photoBase64;
    if (hasData && !isEdit) setShowDiscardConfirm(true);
    else navigate(createPageUrl(`HouseholdDetail?id=${householdId}`));
  }

  function restoreDraft() {
    getDraft(DRAFT_KEY).then(d => {
      if (d) setForm({
        nameMode: d.nameMode || 'simple',
        fullName: d.fullName || '',
        firstNameAr: d.firstNameAr || '',
        fatherNameAr: d.fatherNameAr || '',
        grandfatherNameAr: d.grandfatherNameAr || '',
        familyNameAr: d.familyNameAr || '',
        age: d.age || '',
        gender: d.gender || 'unknown',
        phone: d.phone || '',
        idNumber: d.idNumber || '',
        status: d.status || 'resident',
        specialNeeds: d.specialNeeds || '',
        notes: d.notes || '',
        photoBase64: d.photoBase64 || null,
      });
    });
    setShowDraftPrompt(false);
  }

  const genderOptions = [{ v: 'unknown', l: 'לא ידוע' }, { v: 'male', l: 'זכר' }, { v: 'female', l: 'נקבה' }, { v: 'other', l: 'אחר' }];
  const statusOptions = [{ v: 'resident', l: 'תושב' }, { v: 'guest', l: 'אורח' }, { v: 'unknown', l: 'לא ידוע' }];

  return (
    <div className="min-h-screen bg-background" dir="rtl">
      <div className="bg-card px-4 pb-4 border-b border-border page-header">
        <div className="flex items-center justify-between">
          <button onClick={handleBack} aria-label="חזרה" className="w-12 h-12 flex items-center justify-center rounded-xl bg-muted text-foreground active:scale-[0.97] transition-transform duration-150 ease-out">
            <ArrowRight className="w-6 h-6" />
          </button>
          <div className="text-center">
            <h1 className="text-lg font-bold text-foreground">{isEdit ? 'עריכת תושב' : 'הוספת תושב'}</h1>
            {household && <p className="text-sm text-muted-foreground">בית <span className="tabular-nums">{household.houseNumber}</span></p>}
          </div>
          <StatusBar />
        </div>
      </div>

      <div className="px-4 py-5 space-y-4 pb-48">
        {/* Photo */}
        <div className="bg-card rounded-2xl p-4 border border-border">
          <p className="text-sm font-semibold text-foreground mb-3">תמונה *</p>
          <PhotoCapture value={form.photoBase64} onChange={val => set('photoBase64', val)} />
        </div>

        {/* Name Section */}
        <div className="bg-card rounded-2xl p-4 border border-border space-y-4">
          {/* Toggle */}
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold text-foreground text-base">שם</p>
              <p className="text-sm text-muted-foreground mt-0.5">
                {isQuadruple ? 'الاسم الرباعي — Arabic Quadruple Name' : 'שם רגיל / Regular Name'}
              </p>
            </div>
            <button
              type="button"
              onClick={toggleMode}
              aria-pressed={isQuadruple}
              className={`min-h-12 flex items-center gap-2 px-4 rounded-xl text-base font-medium transition-colors duration-150 ease-out active:scale-[0.97] ${
                isQuadruple ? 'bg-foreground text-background' : 'bg-muted text-foreground'
              }`}
            >
              {isQuadruple
                ? <ToggleRight className="w-5 h-5" />
                : <ToggleLeft className="w-5 h-5" />}
              {isQuadruple ? 'رباعي' : 'רגיל'}
            </button>
          </div>

          {/* Simple mode */}
          {!isQuadruple && (
            <div>
              <label htmlFor="p-fullName" className={labelCls}>שם מלא *</label>
              <input
                id="p-fullName"
                type="text"
                value={form.fullName}
                onChange={e => set('fullName', e.target.value)}
                className={`${fieldCls} h-14 text-lg font-semibold`}
                placeholder="שם מלא"
                autoFocus={!isEdit}
              />
            </div>
          )}

          {/* Quadruple mode */}
          {isQuadruple && (
            <div className="space-y-3" dir="rtl">
              {[
                { field: 'firstNameAr', label: 'שם פרטי — الاسم الأول', placeholder: 'أحمد' },
                { field: 'fatherNameAr', label: 'שם האב — اسم الأب', placeholder: 'محمد' },
                { field: 'grandfatherNameAr', label: 'שם הסב — اسم الجد', placeholder: 'علي' },
                { field: 'familyNameAr', label: 'שם משפחה — اسم العائلة / اللقب', placeholder: 'حسين' },
              ].map(({ field, label, placeholder }) => (
                <div key={field}>
                  <label htmlFor={`p-${field}`} className="block text-sm font-semibold text-foreground mb-1.5">{label} *</label>
                  <input
                    id={`p-${field}`}
                    type="text"
                    dir="rtl"
                    value={form[field]}
                    onChange={e => set(field, e.target.value)}
                    className="w-full h-12 px-4 bg-background border border-input rounded-xl text-base text-foreground placeholder:text-muted-foreground outline-none focus:border-foreground focus:ring-1 focus:ring-ring focus:bg-card"
                    placeholder={placeholder}
                  />
                </div>
              ))}

              {/* Live Preview */}
              {previewName && (
                <div className="bg-warn/15 border border-warn/50 rounded-2xl px-4 py-3 mt-1">
                  <p className="text-sm text-muted-foreground font-medium mb-1">المعاينة / Preview</p>
                  <p className="text-base font-bold text-foreground" dir="rtl">{previewName}</p>
                </div>
              )}
            </div>
          )}

          {/* Other basic fields */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="p-age" className={labelCls}>גיל</label>
              <input id="p-age" type="number" inputMode="numeric" value={form.age} onChange={e => set('age', e.target.value)} className={`${fieldCls} tabular-nums`} placeholder="גיל" />
            </div>
            <div>
              <label htmlFor="p-phone" className={labelCls}>טלפון</label>
              <input id="p-phone" type="tel" dir="ltr" value={form.phone} onChange={e => set('phone', e.target.value)} className={`${fieldCls} tabular-nums text-right`} placeholder="מספר טלפון" />
            </div>
          </div>

          <div>
            <p className={labelCls}>מין</p>
            <div className="flex gap-2 flex-wrap">
              {genderOptions.map(opt => (
                <button key={opt.v} type="button" onClick={() => set('gender', opt.v)} aria-pressed={form.gender === opt.v} className={chip(form.gender === opt.v)}>
                  {opt.l}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className={labelCls}>סטטוס</p>
            <div className="flex gap-2 flex-wrap">
              {statusOptions.map(opt => (
                <button key={opt.v} type="button" onClick={() => set('status', opt.v)} aria-pressed={form.status === opt.v} className={chip(form.status === opt.v)}>
                  {opt.l}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Additional */}
        <div className="bg-card rounded-2xl p-4 border border-border space-y-4">
          <div>
            <label htmlFor="p-id" className={labelCls}>מספר ת.ז.</label>
            <input id="p-id" type="text" inputMode="numeric" value={form.idNumber} onChange={e => set('idNumber', e.target.value)} className={`${fieldCls} tabular-nums`} placeholder="מספר תעודת זהות" />
          </div>
          <div>
            <label htmlFor="p-needs" className={labelCls}>צרכים מיוחדים / הערות</label>
            <textarea id="p-needs" value={form.specialNeeds} onChange={e => set('specialNeeds', e.target.value)} rows={2} className={areaCls} placeholder="צרכים מיוחדים..." />
          </div>
          <div>
            <label htmlFor="p-notes" className={labelCls}>הערות</label>
            <textarea id="p-notes" value={form.notes} onChange={e => set('notes', e.target.value)} rows={2} className={areaCls} placeholder="הערות נוספות..." />
          </div>
        </div>

      </div>

      {/* Fixed Bottom Actions */}
      {/* Error sits above the buttons so it is seen where the thumb just tapped */}
      <div className="fixed bottom-0 inset-x-0 mx-auto max-w-md bg-card border-t border-border px-4 pt-3" style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}>
        <AnimatePresence initial={false}>
          {error && (
            <motion.div
              key="err"
              role="alert"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22, ease: EASE }}
              className="mb-3 flex items-center gap-2 px-3 py-2.5 bg-destructive/10 rounded-xl text-destructive text-sm font-semibold"
            >
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              {error}
            </motion.div>
          )}
        </AnimatePresence>
        <div className="flex gap-3">
        {!isEdit && (
          <button onClick={() => handleSave(true)} disabled={saving} className="flex-1 h-14 bg-secondary text-secondary-foreground rounded-2xl font-semibold text-base active:scale-[0.97] transition-transform duration-150 ease-out flex items-center justify-center gap-2 disabled:opacity-60">
            <UserPlus className="w-5 h-5" />
            שמור + הוסף עוד
          </button>
        )}
        <button onClick={() => handleSave(false)} disabled={saving} className="flex-1 h-14 bg-primary text-primary-foreground rounded-2xl font-bold text-lg active:scale-[0.97] transition-transform duration-150 ease-out flex items-center justify-center gap-2 disabled:opacity-60">
          <Save className="w-5 h-5" />
          {saving ? 'שומר...' : 'שמור'}
        </button>
        </div>
      </div>

      {showDraftPrompt && (
        <ConfirmDialog title="שחזור טיוטה" message="נמצאה טיוטה שלא נשמרה. לשחזר?" confirmLabel="שחזר" cancelLabel="התחל חדש" danger={false}
          onConfirm={restoreDraft} onCancel={() => { clearDraft(DRAFT_KEY); setShowDraftPrompt(false); }} />
      )}
      {showDiscardConfirm && (
        <ConfirmDialog title="בטל הוספה" message="הנתונים שהזנת לא ישמרו. להמשיך?" confirmLabel="כן, בטל"
          onConfirm={() => navigate(createPageUrl(`HouseholdDetail?id=${householdId}`))}
          onCancel={() => setShowDiscardConfirm(false)} />
      )}
      {dupWarning && (
        <ConfirmDialog title="אזהרת כפיל" message={`כבר קיים תושב בשם "${previewName}" בבית זה. להמשיך בכל זאת?`} confirmLabel="המשך" cancelLabel="בטל" danger={false}
          onConfirm={() => { setDupWarning(false); handleSave(false); }}
          onCancel={() => setDupWarning(false)} />
      )}
    </div>
  );
}