"use client";

import { AddCardModal } from "@/components/stackwise/AddCardModal";
import { useToast } from "@/components/ToastProvider";

export function AddCardModalDemo() {
  const toast = useToast();
  return (
    <AddCardModal
      onClose={() => toast.success("Cancel")}
      onSave={() => toast.success("Card saved")}
    />
  );
}