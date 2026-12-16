import React, { useId } from 'react';
import { AlertTriangle } from 'lucide-react';
import { motion } from 'framer-motion';

const EASE = [0.22, 1, 0.36, 1];

export default function ConfirmDialog({ title, message, confirmLabel = 'אישור', cancelLabel = 'ביטול', onConfirm, onCancel, danger = true }) {
  const titleId = useId();
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.22, ease: EASE }}
      className="fixed inset-0 z-50 bg-black/60 flex items-end justify-center p-4"
      style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))' }}
    >
      <motion.div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        initial={{ y: 24 }}
        animate={{ y: 0 }}
        transition={{ type: 'spring', stiffness: 380, damping: 34, mass: 0.7 }}
        className="bg-card text-card-foreground rounded-3xl p-6 w-full max-w-sm"
      >
        <div className="flex flex-col items-center text-center gap-3">
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${danger ? 'bg-destructive/10 text-destructive' : 'bg-warn/20 text-foreground'}`}>
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h3 id={titleId} className="text-lg font-bold text-foreground">{title}</h3>
          <p className="text-base text-muted-foreground">{message}</p>
        </div>
        <div className="flex gap-3 mt-6">
          <button onClick={onCancel} className="flex-1 h-12 rounded-2xl bg-muted text-foreground font-semibold text-base active:scale-[0.97] transition-transform duration-150 ease-out">
            {cancelLabel}
          </button>
          <button onClick={onConfirm} className={`flex-1 h-12 rounded-2xl font-semibold text-base active:scale-[0.97] transition-transform duration-150 ease-out ${danger ? 'bg-destructive text-destructive-foreground' : 'bg-foreground text-background'}`}>
            {confirmLabel}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
