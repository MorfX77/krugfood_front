import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import './feedback.css';

type ToastType = 'success' | 'error' | 'info' | 'warning';

type ToastItem = {
  id: number;
  type: ToastType;
  title?: string;
  message: string;
  duration?: number;
};

type ConfirmOptions = {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
};

type FeedbackContextValue = {
  toast: {
    success: (message: string, title?: string) => void;
    error: (message: string, title?: string) => void;
    info: (message: string, title?: string) => void;
    warning: (message: string, title?: string) => void;
  };
  confirm: (options: ConfirmOptions) => Promise<boolean>;
};

const FeedbackContext = createContext<FeedbackContextValue | null>(null);

type ConfirmState = ConfirmOptions & {
  open: boolean;
  resolve?: (value: boolean) => void;
};

export const FeedbackProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmState>({
    open: false,
    message: '',
  });

  const idRef = useRef(1);

  const removeToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (
      type: ToastType,
      message: string,
      title?: string,
      duration = 3500
    ) => {
      const id = idRef.current++;
      const toast: ToastItem = {
        id,
        type,
        title,
        message,
        duration,
      };

      setToasts((prev) => [...prev, toast]);

      window.setTimeout(() => {
        removeToast(id);
      }, duration);
    },
    [removeToast]
  );

  const confirm = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setConfirmState({
        open: true,
        title: options.title,
        message: options.message,
        confirmText: options.confirmText || 'Подтвердить',
        cancelText: options.cancelText || 'Отмена',
        danger: options.danger || false,
        resolve,
      });
    });
  }, []);

  const closeConfirm = useCallback(
    (result: boolean) => {
      confirmState.resolve?.(result);
      setConfirmState({
        open: false,
        message: '',
      });
    },
    [confirmState]
  );

  const value = useMemo<FeedbackContextValue>(
    () => ({
      toast: {
        success: (message, title) => pushToast('success', message, title),
        error: (message, title) => pushToast('error', message, title),
        info: (message, title) => pushToast('info', message, title),
        warning: (message, title) => pushToast('warning', message, title),
      },
      confirm,
    }),
    [pushToast, confirm]
  );

  return (
    <FeedbackContext.Provider value={value}>
      {children}

      <div className="fb-toast-stack" aria-live="polite" aria-atomic="true">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`fb-toast fb-toast--${toast.type}`}
            role="status"
          >
            <div className="fb-toast__body">
              {toast.title && (
                <div className="fb-toast__title">{toast.title}</div>
              )}
              <div className="fb-toast__message">{toast.message}</div>
            </div>

            <button
              className="fb-toast__close"
              onClick={() => removeToast(toast.id)}
              aria-label="Закрыть уведомление"
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      {confirmState.open && (
        <div
          className="fb-confirm-overlay"
          onClick={() => closeConfirm(false)}
        >
          <div
            className="fb-confirm"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="fb-confirm__header">
              <h3 className="fb-confirm__title">
                {confirmState.title || 'Подтверждение'}
              </h3>
            </div>

            <div className="fb-confirm__content">
              <p className="fb-confirm__message">{confirmState.message}</p>
            </div>

            <div className="fb-confirm__actions">
              <button
                className="fb-btn fb-btn--secondary"
                onClick={() => closeConfirm(false)}
              >
                {confirmState.cancelText || 'Отмена'}
              </button>

              <button
                className={`fb-btn ${
                  confirmState.danger ? 'fb-btn--danger' : 'fb-btn--primary'
                }`}
                onClick={() => closeConfirm(true)}
              >
                {confirmState.confirmText || 'Подтвердить'}
              </button>
            </div>
          </div>
        </div>
      )}
    </FeedbackContext.Provider>
  );
};

export const useFeedback = () => {
  const context = useContext(FeedbackContext);

  if (!context) {
    throw new Error('useFeedback must be used inside FeedbackProvider');
  }

  return context;
};