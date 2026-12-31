import { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'success', duration = 3800) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed bottom-5 right-5 z-[100] flex max-w-sm flex-col gap-2.5">
        {toasts.map((toast) => {
          const styles = {
            success:
              'border-emerald-500/30 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100',
            error:
              'border-rose-500/30 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100',
            info:
              'border-electric-500/30 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100'
          };
          const Icon =
            toast.type === 'error' ? AlertCircle : toast.type === 'info' ? Info : CheckCircle2;
          const iconColor =
            toast.type === 'error'
              ? 'text-rose-500'
              : toast.type === 'info'
                ? 'text-electric-500'
                : 'text-emerald-500';

          return (
            <div
              key={toast.id}
              className={`animate-toast flex items-start gap-3 rounded-2xl border px-4 py-3 shadow-soft ${styles[toast.type] || styles.info}`}
            >
              <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconColor}`} />
              <p className="text-sm font-medium leading-snug">{toast.message}</p>
              <button
                onClick={() => removeToast(toast.id)}
                className="ml-auto rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
