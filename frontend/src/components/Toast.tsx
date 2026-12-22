"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { CheckIcon, ErrorIcon } from "./ui";

type Toast = { id: number; text: string; tone: "success" | "error" };
const ToastContext = createContext<(text: string, tone?: Toast["tone"]) => void>(() => {});

export const useToast = () => useContext(ToastContext);

let nextId = 1;

/** Short confirmations ("Link copied"). Announced politely; errors that need action stay inline instead. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const dismiss = (id: number) => setToasts((t) => t.filter((x) => x.id !== id));
  const show = useCallback((text: string, tone: Toast["tone"] = "success") => {
    const id = nextId++;
    setToasts((t) => [...t.slice(-2), { id, text, tone }]);
    setTimeout(() => dismiss(id), 5000);
  }, []);

  // The top layer is a stack: showing the popover again lifts it above a dialog that opened in the meantime.
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el?.showPopover) return;
    if (el.matches(":popover-open")) el.hidePopover();
    if (toasts.length) el.showPopover();
  }, [toasts]);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        ref={box}
        popover="manual"
        role="status"
        aria-live="polite"
        className="no-print pointer-events-none fixed inset-x-0 top-auto bottom-4 z-50 m-0 w-full flex-col items-center gap-2 border-0 bg-transparent px-4 py-0 open:flex"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto flex animate-fade-in items-center gap-2.5 rounded-full bg-ink py-2.5 pr-2 pl-4 text-sm text-paper shadow-[var(--shadow-lift)]"
          >
            {t.tone === "success" ? <CheckIcon className="size-4 text-marigold" /> : <ErrorIcon className="size-4 text-marigold" />}
            <span>{t.text}</span>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              className="grid size-7 place-items-center rounded-full hover:bg-white/20"
              aria-label="Dismiss"
            >
              <svg viewBox="0 0 20 20" className="size-3.5" aria-hidden="true" stroke="currentColor" strokeWidth="2.2">
                <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
