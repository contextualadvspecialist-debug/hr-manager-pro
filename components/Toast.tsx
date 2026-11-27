import React, { useEffect } from 'react';
import type { ToastMessage } from '../types';
import { XIcon } from './icons';

interface ToastProps {
  toast: ToastMessage;
  onDismiss: (id: number | string) => void;
}

export const Toast: React.FC<ToastProps> = ({ toast, onDismiss }) => {
  useEffect(() => {
    if (toast.persistent) {
      return;
    }
    const duration = toast.type === 'success' ? 2000 : 3000;
    const timer = setTimeout(() => {
      onDismiss(toast.id);
    }, duration);

    return () => {
      clearTimeout(timer);
    };
  }, [toast, onDismiss]);

  const baseClasses = 'p-4 rounded-xl shadow-neumorphic font-semibold bg-base flex items-center justify-between gap-4';
  const typeClasses = {
    success: 'text-success',
    error: 'text-error',
    warning: 'text-warning',
    info: 'text-text-primary'
  };
  const clickableClasses = toast.onClick ? 'cursor-pointer hover:bg-shadow-dark transition-colors' : '';

  const handleWrapperClick = () => {
    if (toast.onClick) {
      toast.onClick();
    }
  };

  const handleDismissClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDismiss(toast.id);
  };

  return (
    <div className={`${baseClasses} ${typeClasses[toast.type]} ${clickableClasses}`} onClick={handleWrapperClick}>
      <span>{toast.message}</span>
      {toast.persistent && (
        <button onClick={handleDismissClick} className="p-1 rounded-full hover:bg-shadow-light transition-colors focus:outline-none" aria-label="Dismiss">
          <XIcon size={16} className="text-text-secondary" />
        </button>
      )}
    </div>
  );
};

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: number | string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  return (
    <div className="fixed top-4 right-4 z-50 space-y-3 w-full max-w-sm">
      {toasts.map(toast => (
        <Toast key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
};
