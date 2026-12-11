"use client";

import { X } from "lucide-react";
import * as React from "react";
import { useEffect } from "react";
import { cn } from "@/lib/utils";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  icon?: React.ReactNode;
  variant?: "dialog" | "drawer";
  closeDisabled?: boolean;
  className?: string;
  children: React.ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  description,
  icon,
  variant = "dialog",
  closeDisabled = false,
  className,
  children,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !closeDisabled) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose, closeDisabled]);

  if (!open) return null;

  return (
    <div
      className={cn(
        "fixed inset-0 z-50 flex bg-black/60 transition-opacity duration-150 ease-out",
        variant === "drawer"
          ? "items-stretch justify-end"
          : "items-center justify-center p-4",
      )}
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? "modal-title" : undefined}
      onClick={(e) => {
        if (e.target === e.currentTarget && !closeDisabled) {
          onClose();
        }
      }}
    >
      <div
        className={cn(
          "flex flex-col bg-card text-card-foreground border border-border transition-transform duration-200 ease-out",
          variant === "drawer"
            ? "h-full w-full max-w-md border-y-0 border-r-0"
            : "max-h-[90dvh] w-full max-w-lg overflow-hidden rounded-xl",
          className,
        )}
      >
        {(title || !closeDisabled) && (
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
            <div className="flex min-w-0 items-center gap-3">
              {icon && (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  {icon}
                </div>
              )}
              {title && (
                <div className="min-w-0">
                  <h2
                    id="modal-title"
                    className="truncate text-base font-semibold text-foreground"
                  >
                    {title}
                  </h2>
                  {description && (
                    <p className="truncate text-xs text-muted-foreground">
                      {description}
                    </p>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={closeDisabled}
              aria-label="Fechar"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground disabled:pointer-events-none disabled:opacity-50 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
