import React, { useState, useEffect } from 'react';
import { User, Edit2, Trash2 } from 'lucide-react';
import { getPhoto } from '../db/database';

export default function PersonCard({ person, onEdit, onDelete }) {
  const [photo, setPhoto] = useState(null);

  useEffect(() => {
    getPhoto(person.id).then(setPhoto);
  }, [person.id]);

  const genderLabel = { male: 'זכר', female: 'נקבה', other: 'אחר', unknown: '' };

  return (
    <div className="bg-card rounded-2xl p-3 border border-border flex items-center gap-3">
      <div className="w-14 h-14 rounded-xl overflow-hidden bg-muted flex-shrink-0">
        {photo ? (
          <img src={photo} alt={person.fullName} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
            <User className="w-7 h-7" />
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-base font-semibold text-foreground truncate">{person.fullName}</p>
        <div className="flex items-center gap-2 text-sm text-muted-foreground mt-0.5">
          {person.age && <span className="tabular-nums">{person.age} שנים</span>}
          {person.gender && person.gender !== 'unknown' && <span>{genderLabel[person.gender]}</span>}
          {person.status === 'guest' && <span className="bg-warn/20 text-foreground text-xs font-medium px-2 py-0.5 rounded-md">אורח</span>}
        </div>
      </div>
      <div className="flex gap-1 flex-shrink-0">
        <button onClick={() => onEdit(person)} aria-label={`ערוך את ${person.fullName}`} className="w-12 h-12 flex items-center justify-center rounded-xl text-foreground active:bg-muted active:scale-[0.97] transition-transform duration-150 ease-out">
          <Edit2 className="w-5 h-5" />
        </button>
        <button onClick={() => onDelete(person)} aria-label={`מחק את ${person.fullName}`} className="w-12 h-12 flex items-center justify-center rounded-xl text-destructive active:bg-destructive/10 active:scale-[0.97] transition-transform duration-150 ease-out">
          <Trash2 className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
