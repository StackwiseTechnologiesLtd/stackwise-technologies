"use client";

import { CircleAlert, CircleCheck, Info, X } from "lucide-react";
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

type ToastOptions = {
  title?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
};

type ToastItem = ToastOptions & {
  id: string;
  message: string;
  variant: ToastVariant;
};

type ConfirmOptions = {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "default" | "danger";
};

type ConfirmState = ConfirmOptions & {
  resolve: (value: boolean) => void;
};

type ToastContextValue = {
  toast: (
    message: string,
    variant?: ToastVariant,
    options?: ToastOptions,
  ) => void;
  error: (message: string, options?: ToastOptions) => void;
  success: (message: string, options?: ToastOptions) => void;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
};

const ToastContext = createContext<ToastContextValue | null>(null);

const DISMISS_MS: Record<ToastVariant, number> = {
  error: 6000,
  success: 4000,
  info: 4000,
};

const TOAST_CONFIG = {
  info: {
    title: "Information",
    icon: Info,
    surface: "border-white/10 bg-[#242426]",
    iconStyle: "bg-white/10 text-white",
  },
  error: {
    title: "Error",
    icon: CircleAlert,
    surface: "border-red-400/15 bg-[#382526]",
    iconStyle: "bg-red-500 text-white",
  },
  success: {
    title: "Success!",
    icon: CircleCheck,
    surface: "border-lime-400/15 bg-[#2c3427]",
    iconStyle: "bg-lime-400 text-[#202719]",
  },
} satisfies Record<
  ToastVariant,
  {
    title: string;
    icon: typeof Info;
    surface: string;
    iconStyle: string;
  }
>;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmation, setConfirmation] = useState<ConfirmState | null>(null);

  const timers = useRef(new Map<string, number>());
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pendingRef = useRef<ConfirmState | null>(null);

  const dismiss = useCallback((id: string) => {
    const timer = timers.current.get(id);

    if (timer !== undefined) {
      window.clearTimeout(timer);
      timers.current.delete(id);
    }

    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    (
      message: string,
      variant: ToastVariant = "info",
      options: ToastOptions = {},
    ) => {
      const id = crypto.randomUUID();

      setToasts((prev) => [...prev, { ...options, id, message, variant }]);

      const timer = window.setTimeout(
        () => dismiss(id),
        DISMISS_MS[variant],
      );

      timers.current.set(id, timer);
    },
    [dismiss],
  );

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
    const pending = pendingRef.current;
    pendingRef.current = null;
    setConfirmation(null);
    pending?.resolve(result);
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
    const activeTimers = timers.current;

    return () => {
      activeTimers.forEach((timer) => window.clearTimeout(timer));
      activeTimers.clear();
      pendingRef.current?.resolve(false);
      pendingRef.current = null;
    };
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({
      toast,
      confirm,
      error: (message, options) => toast(message, "error", options),
      success: (message, options) => toast(message, "success", options),
    }),
    [toast, confirm],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}

      <div
        className="pointer-events-none fixed inset-x-4 bottom-4 z-[100]
          flex flex-col items-end gap-3
          sm:inset-x-auto sm:bottom-6 sm:right-6"
      >
        {toasts.map((item) => {
          const config = TOAST_CONFIG[item.variant];
          const Icon = config.icon;

          return (
            <div
              key={item.id}
              role={item.variant === "error" ? "alert" : "status"}
              className={`toast-enter pointer-events-auto flex w-full
                max-w-md items-center gap-3 rounded-2xl border
                p-4 text-white shadow-xl backdrop-blur-md
                ${config.surface}`}
            >
              <span
                className={`flex size-9 shrink-0 items-center
                  justify-center rounded-full ${config.iconStyle}`}
              >
                <Icon aria-hidden="true" className="size-5" />
              </span>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">
                  {item.title ?? config.title}
                </p>
                <p className="mt-0.5 break-words text-sm text-white/65">
                  {item.message}
                </p>
              </div>

              {item.action ? (
                <button
                  type="button"
                  onClick={() => {
                    dismiss(item.id);
                    item.action?.onClick();
                  }}
                  className="shrink-0 rounded-xl bg-white/10 px-3 py-2
                    text-sm font-medium transition hover:bg-white/20"
                >
                  {item.action.label}
                </button>
              ) : (
                <button
                  type="button"
                  aria-label="Dismiss notification"
                  onClick={() => dismiss(item.id)}
                  className="shrink-0 rounded-lg p-1.5 text-white/50
                    transition hover:bg-white/10 hover:text-white"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby="toast-confirm-title"
        aria-describedby="toast-confirm-message"
        onCancel={(event) => {
          event.preventDefault();
          finishConfirm(false);
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl
          border border-white/10 bg-[#242426] p-6 text-white
          shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm"
      >
        {confirmation && (
          <>
            <span
              className={`mb-4 flex size-10 items-center justify-center
                rounded-full ${confirmation.variant === "danger"
                  ? "bg-red-500 text-white"
                  : "bg-white/10 text-white"
                }`}
            >
              {confirmation.variant === "danger" ? (
                <CircleAlert aria-hidden="true" className="size-6" />
              ) : (
                <Info aria-hidden="true" className="size-6" />
              )}
            </span>

            <h2 id="toast-confirm-title" className="text-lg font-semibold">
              {confirmation.title}
            </h2>

            <p
              id="toast-confirm-message"
              className="mt-2 text-sm leading-relaxed text-white/65"
            >
              {confirmation.message}
            </p>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                autoFocus
                onClick={() => finishConfirm(false)}
                className="rounded-xl bg-white/10 px-4 py-2 text-sm
                  font-medium transition hover:bg-white/20"
              >
                {confirmation.cancelText ?? "Cancel"}
              </button>

              <button
                type="button"
                onClick={() => finishConfirm(true)}
                className={`rounded-xl px-4 py-2 text-sm font-medium
                  transition hover:opacity-85 ${confirmation.variant === "danger"
                    ? "bg-red-600 text-white"
                    : "bg-white text-[#242426]"
                  }`}
              >
                {confirmation.confirmText ?? "Confirm"}
              </button>
            </div>
          </>
        )}
      </dialog>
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