"use client";

import { useEffect, useRef, type ReactNode, type RefObject } from "react";

type PopoverProps = {
  open: boolean;
  onClose: () => void;
  anchorRef: RefObject<HTMLElement | null>;
  title: string;
  children: ReactNode;
  className?: string;
};

/** Anchored dropdown on wide screens, bottom sheet on narrow screens. */
export function Popover({ open, onClose, anchorRef, title, children, className = "" }: PopoverProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (panelRef.current?.contains(target) || anchorRef.current?.contains(target)) return;
      onClose();
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      onClose();
      anchorRef.current?.focus();
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose, anchorRef]);

  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 z-40 bg-ink/40 md:hidden" aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-label={title}
        className={`fixed inset-x-0 bottom-0 z-50 max-h-[85dvh] overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl md:absolute md:inset-x-auto md:bottom-auto md:top-full md:mt-2 md:max-h-none md:rounded-2xl md:p-5 ${className}`}
      >
        <div className="mb-4 flex items-center justify-between md:hidden">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-brand-100 px-4 py-1.5 text-sm font-semibold text-brand-800"
          >
            Listo
          </button>
        </div>
        {children}
      </div>
    </>
  );
}
