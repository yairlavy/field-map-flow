import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, Home as HomeIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { createPageUrl } from '@/utils';
import { initSettings } from '../components/db/database';
import { searchHouseholds, getRecentHouseholds, getHouseholdByNumber, createHousehold, countPeopleInHousehold } from '../components/db/householdOps';
import { getSetting } from '../components/db/database';
import HouseholdCard from '../components/census/HouseholdCard';
import StatusBar from '../components/ui/StatusBar';

const EASE = [0.22, 1, 0.36, 1];

export default function Home() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [households, setHouseholds] = useState([]);
  const [peopleCounts, setPeopleCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [deviceId, setDeviceId] = useState('');

  useEffect(() => {
    initSettings().then(() => {
      getSetting('deviceId').then(id => setDeviceId(id || ''));
      loadHouseholds('');
    });
  }, []);

  const loadHouseholds = useCallback(async (q) => {
    setLoading(true);
    const list = q.trim() ? await searchHouseholds(q.trim()) : await getRecentHouseholds(20);
    setHouseholds(list);
    const counts = {};
    await Promise.all(list.map(async h => { counts[h.id] = await countPeopleInHousehold(h.id); }));
    setPeopleCounts(counts);
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => loadHouseholds(query), 200);
    return () => clearTimeout(timer);
  }, [query, loadHouseholds]);

  async function handleOpenOrCreate() {
    const q = query.trim();
    if (!q) return;
    const existing = await getHouseholdByNumber(q);
    if (existing) { navigate(createPageUrl(`HouseholdDetail?id=${existing.id}`)); return; }
    setCreating(true);
    const { household } = await createHousehold({ houseNumber: q }, deviceId);
    setCreating(false);
    navigate(createPageUrl(`HouseholdDetail?id=${household.id}`));
  }

  return (
    <div className="min-h-screen bg-background" dir="rtl">
      {/* Header */}
      <div className="bg-card px-4 pb-6 border-b border-border page-header">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 bg-primary rounded-xl flex items-center justify-center">
              <HomeIcon className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-foreground leading-tight">מיפוי אוכלוסייה</h1>
              <p className="text-xs text-muted-foreground">Field Census App</p>
            </div>
          </div>
          <StatusBar />
        </div>

        <label htmlFor="house-search" className="sr-only">מספר בית</label>
        <div className="relative">
          <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <input
            id="house-search"
            type="number"
            inputMode="numeric"
            enterKeyHint="go"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleOpenOrCreate()}
            placeholder="הכנס מספר בית..."
            className="w-full h-16 pr-12 pl-4 bg-muted border-2 border-transparent rounded-2xl text-2xl font-bold tabular-nums text-foreground placeholder:text-lg placeholder:font-medium placeholder:text-muted-foreground outline-none focus:border-foreground focus:bg-card transition-colors duration-150 ease-out"
          />
        </div>

        <AnimatePresence initial={false}>
          {query.trim() && (
            <motion.button
              key="open-create"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: EASE }}
              whileTap={{ scale: 0.97 }}
              onClick={handleOpenOrCreate}
              disabled={creating}
              className="w-full h-14 mt-3 bg-primary text-primary-foreground rounded-2xl font-bold text-lg flex items-center justify-center gap-2 select-none disabled:opacity-60"
            >
              <Plus className="w-6 h-6" strokeWidth={2.5} />
              {creating ? 'פותח...' : <span>פתח / צור בית <span className="tabular-nums">{query}</span></span>}
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* List */}
      <div className="px-4 py-5">
        <h2 className="text-sm font-semibold text-muted-foreground mb-3">
          {query.trim() ? 'תוצאות חיפוש' : 'בתים אחרונים'}
        </h2>

        {/* Skeleton only before the first list arrives; searching keeps the old rows until new ones land. */}
        {loading && households.length === 0 ? (
          <div className="space-y-2" aria-busy="true" aria-label="טוען בתים">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-card border border-border rounded-2xl p-4 h-[84px] flex flex-col justify-center gap-2.5">
                <div className="h-5 w-24 rounded-md bg-muted animate-pulse" />
                <div className="h-3.5 w-40 rounded-md bg-muted animate-pulse" />
              </div>
            ))}
          </div>
        ) : households.length === 0 ? (
          <div className="flex flex-col items-center text-center py-14 px-6">
            <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mb-4">
              <HomeIcon className="w-7 h-7 text-muted-foreground" />
            </div>
            <p className="text-base font-semibold text-foreground">
              {query.trim() ? <>בית <span className="tabular-nums">{query}</span> עוד לא קיים</> : 'אין בתים עדיין'}
            </p>
            <p className="text-sm text-muted-foreground mt-1 max-w-[30ch]">
              {query.trim() ? 'לחץ "פתח / צור בית" כדי לפתוח אותו' : 'הקלד מספר בית בשדה למעלה ולחץ Enter כדי לפתוח בית'}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <AnimatePresence initial={false}>
              {households.map((h, i) => (
                <motion.div
                  key={h.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0, transition: { duration: 0.22, ease: EASE, delay: Math.min(i, 8) * 0.04 } }}
                  exit={{ opacity: 0, transition: { duration: 0.16, ease: EASE } }}
                >
                  <HouseholdCard
                    household={h}
                    peopleCount={peopleCounts[h.id] || 0}
                    onClick={() => navigate(createPageUrl(`HouseholdDetail?id=${h.id}`))}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}