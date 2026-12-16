import React from 'react';
import { Users, Clock, ChevronLeft } from 'lucide-react';

function timeAgo(dateStr) {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `לפני ${mins} דקות`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `לפני ${hrs} שעות`;
  return `לפני ${Math.floor(hrs / 24)} ימים`;
}

export default function HouseholdCard({ household, peopleCount, onClick }) {
  return (
    <button
      onClick={onClick}
      className="w-full min-h-[84px] text-right bg-card rounded-2xl px-4 py-3.5 border border-border active:scale-[0.97] active:bg-muted transition-transform duration-150 ease-out flex items-center gap-3 outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2">
          <span className="text-xl font-bold text-foreground">בית <span className="tabular-nums">{household.houseNumber}</span></span>
          {household.area && (
            <span className="text-sm font-medium text-muted-foreground truncate">{household.area}</span>
          )}
        </div>
        {household.address && (
          <p className="text-sm text-muted-foreground truncate mt-0.5">{household.address}</p>
        )}
        <div className="flex items-center gap-4 mt-1.5 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5"><Users className="w-4 h-4" /><span className="font-semibold text-foreground tabular-nums">{peopleCount}</span> אנשים</span>
          <span className="flex items-center gap-1.5"><Clock className="w-4 h-4" />{timeAgo(household.updatedAt)}</span>
        </div>
      </div>
      <ChevronLeft className="w-6 h-6 text-muted-foreground flex-shrink-0" />
    </button>
  );
}
