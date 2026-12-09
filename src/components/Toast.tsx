'use client';

import React, { useState } from 'react';
import { X, CheckCircle, AlertCircle, AlertTriangle, Info } from 'lucide-react';
import { Toast as ToastType, useToast } from '@/contexts/ToastContext';

const iconMap = {
  success: CheckCircle,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

const colorMap = {
  success: {
    bg: 'bg-[#164346]/95',
    border: 'border-[#D8D7D2]/25',
    icon: 'text-emerald-400',
    text: 'text-[#F4F3EF]',
  },
  error: {
    bg: 'bg-[#7B241E]/95',
    border: 'border-[#9E291E]',
    icon: 'text-[#F4F3EF]',
    text: 'text-[#F4F3EF]',
  },
  warning: {
    bg: 'bg-[#164346]/95',
    border: 'border-amber-400/50',
    icon: 'text-amber-300',
    text: 'text-[#F4F3EF]',
  },
  info: {
    bg: 'bg-[#112024]/95',
    border: 'border-[#D8D7D2]/25',
    icon: 'text-[#D8D7D2]',
    text: 'text-[#D8D7D2]',
  },
};

interface ToastItemProps {
  toast: ToastType;
  onDismiss: (id: string) => void;
}

function ToastItem({ toast, onDismiss }: ToastItemProps) {
  const [isExiting, setIsExiting] = useState(false);
  const Icon = iconMap[toast.type];
  const colors = colorMap[toast.type];

  const handleDismiss = () => {
    setIsExiting(true);
    setTimeout(() => onDismiss(toast.id), 200);
  };

  return (
    <div
      className={`
        flex items-start gap-3 p-4 rounded-xl border backdrop-blur-xl
        shadow-[0_12px_32px_rgba(0,0,0,0.4)] max-w-sm w-full
        ${colors.bg} ${colors.border}
        ${isExiting ? 'animate-toast-out' : 'animate-toast-in'}
      `}
      role="alert"
      aria-live="polite"
    >
      <Icon className={`w-5 h-5 flex-shrink-0 mt-0.5 ${colors.icon}`} />
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-medium ${colors.text}`}>{toast.message}</p>
        {toast.action && (
          <button
            onClick={() => {
              toast.action?.onClick();
              handleDismiss();
            }}
            className={`mt-2 text-sm font-medium underline hover:no-underline ${colors.icon}`}
          >
            {toast.action.label}
          </button>
        )}
      </div>
      <button
        onClick={handleDismiss}
        className={`flex-shrink-0 p-1 rounded-lg hover:bg-white/10 transition-colors ${colors.icon}`}
        aria-label="Dismiss"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

export function ToastContainer() {
  const { toasts, removeToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-20 lg:bottom-4 right-4 z-[110] flex flex-col gap-2"
      aria-label="Notifications"
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={removeToast} />
      ))}
    </div>
  );
}

export default ToastItem;
