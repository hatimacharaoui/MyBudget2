import React from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error';
  message: string;
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export const Toast: React.FC<ToastProps> = ({ toast, onDismiss }) => {
  if (!toast) return null;

  const isError = toast.type === 'error';

  return (
    <div
      role="alert"
      className={`fixed top-4 right-4 z-50 flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium shadow-lg border max-w-sm theme-surface-transition ${
        isError ? '' : 'themed-card'
      }`}
      style={{
        backgroundColor: isError ? 'var(--danger-soft)' : undefined,
        borderColor: isError ? 'var(--danger)' : 'var(--border-strong)',
        color: isError ? 'var(--danger)' : 'var(--text-primary)',
      }}
    >
      {isError ? (
        <AlertCircle className="w-4 h-4 shrink-0" style={{ color: 'var(--danger)' }} />
      ) : (
        <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: 'var(--income)' }} />
      )}
      <span className="flex-1">{toast.message}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="p-1 rounded-lg opacity-70 hover:opacity-100 cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
