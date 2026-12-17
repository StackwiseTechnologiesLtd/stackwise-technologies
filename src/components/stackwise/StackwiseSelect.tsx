"use client";

import { DropdownChevron } from "@/components/stackwise/DropdownChevron";
import { useDismissable } from "@/components/stackwise/use-dismissable";
import { useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";

import "./stackwise-dropdown.css";

export type StackwiseSelectOption<T extends string = string> = {
  value: T;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
};

export function StackwiseSelect<T extends string>({
  value,
  onChange,
  options,
  placeholder = "Select…",
  searchable = false,
  disabled = false,
  className = "",
  "aria-label": ariaLabel,
  leading,
  portaled = false,
  compact = false,
}: {
  value: T | "";
  onChange: (v: T) => void;
  options: StackwiseSelectOption<T>[];
  placeholder?: string;
  searchable?: boolean;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
  /** e.g. country flag slot in trigger (reference phone field) */
  leading?: React.ReactNode;
  /** Render menu in a fixed layer (scrollable kanban / overflow clips). */
  portaled?: boolean;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [panelStyle, setPanelStyle] = useState<CSSProperties | undefined>();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  useDismissable(open, () => setOpen(false), rootRef, portaled ? panelRef : undefined);

  useLayoutEffect(() => {
    if (!open || !portaled) return;
    const trigger = triggerRef.current;
    if (!trigger) return;

    const gap = 6;
    const maxPanelH = Math.min(256, window.innerHeight * 0.5);

    const position = () => {
      const rect = trigger.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom - gap;
      const spaceAbove = rect.top - gap;
      const dropUp = spaceBelow < 120 && spaceAbove > spaceBelow;
      const maxHeight = Math.min(maxPanelH, dropUp ? spaceAbove : spaceBelow);

      if (dropUp) {
        setPanelStyle({
          position: "fixed",
          left: rect.left,
          width: rect.width,
          bottom: window.innerHeight - rect.top + gap,
          maxHeight: Math.max(96, maxHeight),
          zIndex: 200,
        });
      } else {
        setPanelStyle({
          position: "fixed",
          left: rect.left,
          width: rect.width,
          top: rect.bottom + gap,
          maxHeight: Math.max(96, maxHeight),
          zIndex: 200,
        });
      }
    };

    position();
    window.addEventListener("scroll", position, true);
    window.addEventListener("resize", position);
    return () => {
      window.removeEventListener("scroll", position, true);
      window.removeEventListener("resize", position);
    };
  }, [open, portaled]);

  const selected = options.find((o) => o.value === value);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.description?.toLowerCase().includes(q) ?? false),
    );
  }, [options, query]);

  const rootClass = [
    "sw-dd-root",
    open ? "sw-dd-root--open" : "",
    compact ? "sw-dd-root--compact" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const panel = open ? (
    <div
      ref={panelRef}
      className={`sw-dd-panel ${portaled ? "sw-dd-panel--portaled admin-shell text-foreground" : ""}`.trim()}
      style={portaled ? panelStyle : undefined}
      role="presentation"
    >
      {searchable ? (
        <div className="sw-dd-search">
          <span aria-hidden>⌕</span>
          <input
            className="sw-dd-search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search"
            autoFocus
          />
        </div>
      ) : null}
      <ul id={listId} className="sw-dd-list" role="listbox" aria-label={ariaLabel ?? "Options"}>
        {filtered.map((o) => (
          <li key={o.value} role="presentation">
            <button
              type="button"
              role="option"
              aria-selected={o.value === value}
              disabled={o.disabled}
              className={`sw-dd-option ${o.value === value ? "sw-dd-option--selected" : ""}`.trim()}
              onClick={() => {
                onChange(o.value);
                setOpen(false);
                setQuery("");
              }}
            >
              {o.icon ? <span className="sw-dd-option-icon">{o.icon}</span> : null}
              <span className="sw-dd-option-body">
                <span className="sw-dd-option-title">{o.label}</span>
                {o.description ? (
                  <span className="sw-dd-option-desc">{o.description}</span>
                ) : null}
              </span>
              <span className="sw-dd-option-check" aria-hidden>
                ✓
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  ) : null;

  return (
    <div ref={rootRef} className={rootClass}>
      <button
        ref={triggerRef}
        type="button"
        className="sw-dd-trigger"
        disabled={disabled}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={listId}
        aria-label={ariaLabel}
        onClick={() => setOpen((o) => !o)}
      >
        {leading ?? (selected?.icon ? <span className="sw-dd-option-icon">{selected.icon}</span> : null)}
        <span
          className={`sw-dd-trigger-label ${selected ? "" : "sw-dd-trigger-placeholder"}`.trim()}
        >
          {selected ? selected.label : placeholder}
        </span>
        {selected?.description ? (
          <span className="sw-dd-option-desc">{selected.description}</span>
        ) : null}
        <span className="sw-dd-chevron-wrap">
          <DropdownChevron open={open} />
        </span>
      </button>
      {portaled && typeof document !== "undefined"
        ? createPortal(panel, document.body)
        : panel}
    </div>
  );
}