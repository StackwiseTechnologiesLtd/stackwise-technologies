"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

type ToastVariant = "error" | "success" | "info";

type ToastItem = {
  id: string;
  message: string;
  variant: ToastVariant;
};

type ConfirmOptions = {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "danger" | "default";
};

type ConfirmState = ConfirmOptions & {
  resolve: (value: boolean) => void;
};

type ToastContextValue = {
  toast: (message: string, variant?: ToastVariant) => void;
  error: (message: string) => void;
  success: (message: string) => void;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
};

const ToastContext = createContext<ToastContextValue | null>(null);

const DISMISS_MS: Record<ToastVariant, number> = {
  error: 6000,
  success: 4000,
  info: 4000,
};

const VARIANT_STYLES: Record<ToastVariant, string> = {
  error: "border-red-900/60 bg-red-950/95 text-red-100",
  success: "border-emerald-900/60 bg-emerald-950/95 text-emerald-100",
  info: "border-line bg-panel/95 text-foreground",
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const toast = useCallback(
    (message: string, variant: ToastVariant = "info") => {
      const id = crypto.randomUUID();
      setToasts((prev) => [...prev, { id, message, variant }]);
      window.setTimeout(() => dismiss(id), DISMISS_MS[variant]);
    },
    [dismiss],
  );

  const value = useMemo(
    () => ({
      toast,
      confirm,
      error: (message: string) => toast(message, "error"),
      success: (message: string) => toast(message, "success"),
    }),
    [toast, confirm],
  );

  const [confirmation, setConfirmation] =
    useState<ConfirmState | null>(null);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const pendingRef = useRef<ConfirmState | null>(null);

  const confirm = useCallback(
    (options: ConfirmOptions): Promise<boolean> => {
      // Cancel any previous pending confirmation.
      pendingRef.current?.resolve(false);

      return new Promise<boolean>((resolve) => {
        const next = { ...options, resolve };
        pendingRef.current = next;
        setConfirmation(next);
      });
    },
    [],
  );

  const finishConfirm = useCallback((result: boolean) => {
    pendingRef.current?.resolve(result);
    pendingRef.current = null;
    setConfirmation(null);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (confirmation && dialog && !dialog.open) {
      dialog.showModal();
    } else if (!confirmation && dialog?.open) {
      dialog.close();
    }
  }, [confirmation]);

  useEffect(() => {
    return () => {
      pendingRef.current?.resolve(false);
      pendingRef.current = null;
    };
  }, []);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-4 z-[100] flex flex-col items-center gap-2 px-4 sm:items-end sm:px-6"
      >
        {toasts.map((item) => (
          <div
            key={item.id}
            role="alert"
            className={`toast-enter pointer-events-auto w-full max-w-sm rounded-xl border px-4 py-3 text-sm shadow-lg backdrop-blur-md ${VARIANT_STYLES[item.variant]}`}
          >
            {item.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return ctx;
}
