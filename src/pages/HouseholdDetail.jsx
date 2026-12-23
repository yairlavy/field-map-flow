import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Plus, Edit2, Trash2, Users, Clock, MapPin } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { createPageUrl } from '@/utils';
import { getHousehold, deleteHousehold } from '../components/db/householdOps';
import { getPeopleByHousehold, deletePerson } from '../components/db/peopleOps';
import PersonCard from '../components/census/PersonCard';
import ConfirmDialog from '../components/census/ConfirmDialog';
import StatusBar from '../components/ui/StatusBar';

const EASE = [0.22, 1, 0.36, 1];
const iconBtn = 'w-12 h-12 flex items-center justify-center rounded-xl select-none active:scale-[0.97] transition-transform duration-150 ease-out';

function timeAgo(dateStr) {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `לפני ${mins} דקות`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `לפני ${hrs} שעות`;
  return `לפני ${Math.floor(hrs / 24)} ימים`;
}

export default function HouseholdDetail() {
  const navigate = useNavigate();
  // Read once: during the exit animation the address already belongs to the next page
  const [params] = useState(() => new URLSearchParams(window.location.search));
  const householdId = params.get('id');

  const [household, setHousehold] = useState(null);
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleteStep, setDeleteStep] = useState(0);

  useEffect(() => { load(); }, [householdId]);

  async function load() {
    setLoading(true);
    const [h, p] = await Promise.all([getHousehold(householdId), getPeopleByHousehold(householdId)]);
    setHousehold(h);
    setPeople(p);
    setLoading(false);
  }

  if (loading) return (
    <div className="min-h-screen bg-background" dir="rtl" aria-busy="true" aria-label="טוען בית">
      <div className="bg-card px-4 pb-5 border-b border-border page-header">
        <div className="h-12 mb-4" />
        <div className="h-9 w-32 rounded-lg bg-muted animate-pulse" />
        <div className="h-4 w-48 rounded-md bg-muted animate-pulse mt-3" />
      </div>
      <div className="px-4 py-5 space-y-2">
        {[1, 2].map(i => <div key={i} className="h-20 rounded-2xl bg-card border border-border animate-pulse" />)}
      </div>
    </div>
  );
  if (!household) return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4 px-6 text-center" dir="rtl">
      <p className="text-lg font-semibold text-foreground">הבית לא נמצא</p>
      <p className="text-sm text-muted-foreground">ייתכן שהוא נמחק מהמכשיר הזה.</p>
      <button onClick={() => navigate(createPageUrl('Home'))} className="h-12 px-6 rounded-2xl bg-secondary text-secondary-foreground font-semibold">חזרה לרשימת הבתים</button>
    </div>
  );

  return (
    <div className="min-h-screen bg-background" dir="rtl">
      <div className="bg-card px-4 pb-5 border-b border-border page-header">
        <div className="flex items-center justify-between mb-4">
          <button onClick={() => navigate(createPageUrl('Home'))} aria-label="חזרה" className={`${iconBtn} bg-muted text-foreground`}>
            <ArrowRight className="w-6 h-6" />
          </button>
          <StatusBar />
          <div className="flex gap-2">
            <button onClick={() => navigate(createPageUrl(`EditHousehold?id=${householdId}`))} aria-label="ערוך פרטי בית" className={`${iconBtn} bg-muted text-foreground`}>
              <Edit2 className="w-5 h-5" />
            </button>
            <button onClick={() => { setConfirmDelete('household'); setDeleteStep(1); }} aria-label="מחק בית" className={`${iconBtn} bg-destructive/10 text-destructive`}>
              <Trash2 className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div>
          <h1 className="text-4xl font-bold tracking-tight text-foreground">בית <span className="tabular-nums">{household.houseNumber}</span></h1>
          {household.area && <p className="text-lg text-foreground mt-1">{household.area}</p>}
          {household.address && <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-1"><MapPin className="w-4 h-4" />{household.address}</p>}
        </div>

        <div className="flex gap-4 mt-4">
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Users className="w-4 h-4" />
            <span className="font-semibold text-foreground tabular-nums">{people.length}</span>
            <span>אנשים</span>
          </div>
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Clock className="w-4 h-4" />
            <span>{timeAgo(household.updatedAt)}</span>
          </div>
        </div>
      </div>

      <div className="px-4 py-5">
        <h2 className="text-sm font-semibold text-muted-foreground mb-3">תושבים</h2>

        {people.length === 0 ? (
          <div className="flex flex-col items-center text-center py-14 px-6">
            <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mb-4">
              <Users className="w-7 h-7 text-muted-foreground" />
            </div>
            <p className="text-base font-semibold text-foreground">אין תושבים בבית הזה עדיין</p>
            <p className="text-sm text-muted-foreground mt-1">הכפתור למטה מוסיף את התושב הראשון</p>
          </div>
        ) : (
          <div className="space-y-2">
            <AnimatePresence initial={false}>
              {people.map(p => (
                <motion.div
                  key={p.id}
                  layout
                  exit={{ opacity: 0, x: 24, transition: { duration: 0.22, ease: EASE } }}
                  transition={{ type: 'spring', stiffness: 380, damping: 34, mass: 0.7 }}
                >
                  <PersonCard
                    person={p}
                    onEdit={person => navigate(createPageUrl(`AddPerson?householdId=${householdId}&personId=${person.id}`))}
                    onDelete={person => { setConfirmDelete(person); setDeleteStep(1); }}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      <div className="fixed bottom-0 inset-x-0 mx-auto max-w-md px-4 pt-3 bg-background/95 border-t border-border" style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}>
        <button
          onClick={() => navigate(createPageUrl(`AddPerson?householdId=${householdId}`))}
          className="w-full h-14 bg-primary text-primary-foreground rounded-2xl font-bold text-lg active:scale-[0.97] transition-transform duration-150 ease-out flex items-center justify-center gap-2 select-none"
        >
          <Plus className="w-6 h-6" strokeWidth={2.5} />
          הוסף אדם לבית <span className="tabular-nums">{household.houseNumber}</span>
        </button>
      </div>

      <div className="h-28" />

      {confirmDelete && confirmDelete !== 'household' && (
        <ConfirmDialog
          title="מחק תושב"
          message={`האם למחוק את ${confirmDelete.fullName}? לא ניתן לשחזר.`}
          confirmLabel="מחק"
          onConfirm={async () => { await deletePerson(confirmDelete.id); setPeople(prev => prev.filter(p => p.id !== confirmDelete.id)); setConfirmDelete(null); setDeleteStep(0); }}
          onCancel={() => { setConfirmDelete(null); setDeleteStep(0); }}
        />
      )}
      {confirmDelete === 'household' && deleteStep === 1 && (
        <ConfirmDialog
          title="מחק בית"
          message={`האם למחוק את בית ${household.houseNumber}? כל ${people.length} התושבים ימחקו.`}
          confirmLabel="כן, מחק"
          onConfirm={() => setDeleteStep(2)}
          onCancel={() => { setConfirmDelete(null); setDeleteStep(0); }}
        />
      )}
      {confirmDelete === 'household' && deleteStep === 2 && (
        <ConfirmDialog
          title="אישור סופי"
          message={`פעולה זו בלתי הפיכה. למחוק לצמיתות את בית ${household.houseNumber} ו-${people.length} תושביו?`}
          confirmLabel="מחק לצמיתות"
          onConfirm={async () => { await deleteHousehold(householdId); navigate(createPageUrl('Home')); }}
          onCancel={() => { setConfirmDelete(null); setDeleteStep(0); }}
        />
      )}
    </div>
  );
}