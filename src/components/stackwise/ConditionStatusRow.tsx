"use client";

import { DropdownChevron } from "@/components/stackwise/DropdownChevron";
import { useDismissable } from "@/components/stackwise/use-dismissable";
import { useId, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";

import "./stackwise-dropdown.css";
import "./condition-status.css";

export type ConditionJoin = "and" | "or" | "where";

export type ConditionStatusOption = {
  value: string;
  label: string;
  /** Status dot in tags and list */
  dotColor?: string;
};

export type ConditionStatusRowProps = {
  join?: ConditionJoin;
  field: string;
  onFieldChange?: (value: string) => void;
  fieldOptions?: ConditionStatusOption[];
  operator: string;
  onOperatorChange?: (value: string) => void;
  operatorOptions?: { value: string; label: string }[];
  values: string[];
  onValuesChange?: (next: string[]) => void;
  valueOptions: ConditionStatusOption[];
  onRemove?: () => void;
  disabled?: boolean;
  className?: string;
};

const DEFAULT_FIELDS: ConditionStatusOption[] = [
  { value: "status", label: "status" },
  { value: "severity", label: "severity" },
  { value: "service", label: "service" },
];

const DEFAULT_OPERATORS = [
  { value: "any", label: "is any of" },
  { value: "none", label: "is none of" },
  { value: "eq", label: "is" },
];

/** Filter builder row — field, operator, status values with dots, remove (reference: condition status). */
export function ConditionStatusRow({
  join = "and",
  field,
  onFieldChange,
  fieldOptions = DEFAULT_FIELDS,
  operator,
  onOperatorChange,
  operatorOptions = DEFAULT_OPERATORS,
  values,
  onValuesChange,
  valueOptions,
  onRemove,
  disabled = false,
  className = "",
}: ConditionStatusRowProps) {
  return (
    <div className={`sw-condition-row ${className}`.trim()} role="group" aria-label="Filter condition">
      <span className="sw-condition-join">{join}</span>
      <FieldChip
        value={field}
        options={fieldOptions}
        onChange={onFieldChange}
        disabled={disabled || !onFieldChange}
      />
      <OperatorChip
        value={operator}
        options={operatorOptions}
        onChange={onOperatorChange}
        disabled={disabled || !onOperatorChange}
      />
      <ValueChip
        values={values}
        options={valueOptions}
        onChange={onValuesChange}
        disabled={disabled || !onValuesChange}
        className="sw-condition-chip--grow"
      />
      {onRemove ? (
        <button
          type="button"
          className="sw-condition-remove"
          aria-label="Remove condition"
          disabled={disabled}
          onClick={onRemove}
        >
          <TrashIcon />
        </button>
      ) : null}
    </div>
  );
}

function FieldChip({
  value,
  options,
  onChange,
  disabled,
}: {
  value: string;
  options: ConditionStatusOption[];
  onChange?: (v: string) => void;
  disabled?: boolean;
}) {
  const selected = options.find((o) => o.value === value);
  return (
    <CompactSelect
      className="sw-condition-chip"
      ariaLabel="Field"
      value={value}
      disabled={disabled}
      onChange={onChange}
      options={options.map((o) => ({
        value: o.value,
        label: o.label,
        render: (
          <>
            <WarningIcon />
            <span className="sw-condition-field-label">{o.label}</span>
          </>
        ),
      }))}
      trigger={
        <>
          <WarningIcon />
          <span className="sw-condition-field-label">{selected?.label ?? value}</span>
        </>
      }
    />
  );
}

function OperatorChip({
  value,
  options,
  onChange,
  disabled,
}: {
  value: string;
  options: { value: string; label: string }[];
  onChange?: (v: string) => void;
  disabled?: boolean;
}) {
  const selected = options.find((o) => o.value === value);
  return (
    <CompactSelect
      className="sw-condition-chip"
      ariaLabel="Operator"
      value={value}
      disabled={disabled}
      onChange={onChange}
      options={options.map((o) => ({ value: o.value, label: o.label }))}
      trigger={<span className="text-[13px] font-medium">{selected?.label ?? value}</span>}
    />
  );
}

function ValueChip({
  values,
  options,
  onChange,
  disabled,
  className = "",
}: {
  values: string[];
  options: ConditionStatusOption[];
  onChange?: (next: string[]) => void;
  disabled?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  useDismissable(open, () => setOpen(false), rootRef);

  const optionMap = useMemo(() => new Map(options.map((o) => [o.value, o])), [options]);
  const selected = values.map((v) => optionMap.get(v)).filter(Boolean) as ConditionStatusOption[];

  function toggle(id: string) {
    if (!onChange) return;
    if (values.includes(id)) onChange(values.filter((v) => v !== id));
    else onChange([...values, id]);
  }

  function removeOne(id: string, e: MouseEvent | KeyboardEvent) {
    e.stopPropagation();
    onChange?.(values.filter((v) => v !== id));
  }

  return (
    <div
      ref={rootRef}
      className={`sw-dd-root sw-condition-chip ${className} ${open ? "sw-dd-root--open" : ""}`.trim()}
    >
      <button
        type="button"
        className="sw-dd-trigger"
        disabled={disabled}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={listId}
        aria-label="Status values"
        onClick={() => setOpen((o) => !o)}
      >
        <span className="sw-condition-value-tags">
          {selected.length === 0 ? (
            <span className="sw-dd-trigger-placeholder text-[13px]">Choose values…</span>
          ) : (
            selected.map((o) => (
              <span key={o.value} className="sw-condition-value-tag">
                <span
                  className="sw-condition-value-dot"
                  style={{ backgroundColor: o.dotColor ?? "#ef4444" }}
                  aria-hidden
                />
                <span className="truncate">{o.label}</span>
                {onChange ? (
                  <span
                    role="button"
                    tabIndex={0}
                    className="sw-condition-value-remove"
                    aria-label={`Remove ${o.label}`}
                    onClick={(e) => removeOne(o.value, e)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        removeOne(o.value, e);
                      }
                    }}
                  >
                    ×
                  </span>
                ) : null}
              </span>
            ))
          )}
        </span>
        <span className="sw-dd-chevron-wrap">
          <DropdownChevron open={open} />
        </span>
      </button>
      {open ? (
        <div className="sw-dd-panel" role="presentation">
          <ul id={listId} className="sw-dd-list" role="listbox" aria-multiselectable aria-label="Status values">
            {options.map((o) => {
              const on = values.includes(o.value);
              return (
                <li key={o.value} role="presentation">
                  <button
                    type="button"
                    role="option"
                    aria-selected={on}
                    className={`sw-dd-option ${on ? "sw-dd-option--selected" : ""}`.trim()}
                    onClick={() => toggle(o.value)}
                  >
                    <span className="sw-dd-checkbox" aria-hidden>
                      {on ? "✓" : null}
                    </span>
                    <span
                      className="sw-condition-option-dot"
                      style={{ backgroundColor: o.dotColor ?? "#ef4444" }}
                      aria-hidden
                    />
                    <span className="sw-dd-option-body">
                      <span className="sw-dd-option-title">{o.label}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

type CompactOption = {
  value: string;
  label: string;
  render?: ReactNode;
};

function CompactSelect({
  value,
  options,
  onChange,
  trigger,
  ariaLabel,
  disabled,
  className = "",
}: {
  value: string;
  options: CompactOption[];
  onChange?: (v: string) => void;
  trigger: ReactNode;
  ariaLabel: string;
  disabled?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  useDismissable(open, () => setOpen(false), rootRef);

  return (
    <div
      ref={rootRef}
      className={`sw-dd-root ${className} ${open ? "sw-dd-root--open" : ""}`.trim()}
    >
      <button
        type="button"
        className="sw-dd-trigger flex items-center gap-1.5"
        disabled={disabled}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={listId}
        aria-label={ariaLabel}
        onClick={() => !disabled && setOpen((o) => !o)}
      >
        {trigger}
        <span className="sw-dd-chevron-wrap">
          <DropdownChevron open={open} />
        </span>
      </button>
      {open && onChange ? (
        <div className="sw-dd-panel" role="presentation" style={{ minWidth: "9rem" }}>
          <ul id={listId} className="sw-dd-list" role="listbox" aria-label={ariaLabel}>
            {options.map((o) => {
              const selected = o.value === value;
              return (
                <li key={o.value} role="presentation">
                  <button
                    type="button"
                    role="option"
                    aria-selected={selected}
                    className={`sw-dd-option ${selected ? "sw-dd-option--selected" : ""}`.trim()}
                    onClick={() => {
                      onChange(o.value);
                      setOpen(false);
                    }}
                  >
                    {o.render ? (
                      <span className="flex items-center gap-1.5">{o.render}</span>
                    ) : (
                      <span className="sw-dd-option-body">
                        <span className="sw-dd-option-title">{o.label}</span>
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function WarningIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      className="size-3.5 shrink-0 text-muted"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M8 2.25L14.25 13H1.75L8 2.25Z" />
      <path d="M8 6.25V9" />
      <circle cx="8" cy="11.25" r="0.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M6.25 3.25h3.5" />
      <path d="M5.5 3.25V2.75a.75.75 0 0 1 .75-.75h3.5a.75.75 0 0 1 .75.75v.5" />
      <path d="M3.25 4.25h9.5" />
      <path d="M4.75 4.25l.5 7.25a.75.75 0 0 0 .75.7h4a.75.75 0 0 0 .75-.7l.5-7.25" />
    </svg>
  );
}