"use client";

import {
  ConditionStatusRow,
  type ConditionStatusOption,
} from "@/components/stackwise/ConditionStatusRow";
import { useState } from "react";

export const CONDITION_STATUS_VALUE_OPTIONS: ConditionStatusOption[] = [
  { value: "error", label: "Error", dotColor: "#ef4444" },
  { value: "timeout", label: "Timeout", dotColor: "#ef4444" },
  { value: "warning", label: "Warning", dotColor: "#f97316" },
  { value: "ok", label: "OK", dotColor: "#22c55e" },
];

export function ConditionStatusDemoStack() {
  const [field, setField] = useState("status");
  const [operator, setOperator] = useState("any");
  const [values, setValues] = useState<string[]>(["error", "timeout"]);

  return (
    <ConditionStatusRow
      join="and"
      field={field}
      onFieldChange={setField}
      operator={operator}
      onOperatorChange={setOperator}
      values={values}
      onValuesChange={setValues}
      valueOptions={CONDITION_STATUS_VALUE_OPTIONS}
      onRemove={() => setValues([])}
    />
  );
}