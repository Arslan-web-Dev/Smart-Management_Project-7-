"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmDialog } from "@/components/modal";
import { useToast } from "@/components/toast";
import { apiRequest, errorMessage } from "@/lib/client-api";

export function DeleteAssessmentButton({
  id,
  name,
  redirectTo,
  label = "×",
}: {
  id: string;
  name: string;
  redirectTo?: string;
  label?: string;
}) {
  const router = useRouter();
  const { pushToast } = useToast();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  async function remove() {
    setBusy(true);
    try {
      await apiRequest(`/api/assessments/${id}`, { method: "DELETE" });
      pushToast("Assessment deleted.", "success");
      setConfirming(false);
      if (redirectTo) router.push(redirectTo);
      router.refresh();
    } catch (requestError) {
      pushToast(errorMessage(requestError), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="icon-button danger"
        onClick={() => setConfirming(true)}
        aria-label={`Delete ${name} assessment`}
        title="Delete assessment"
      >
        {label}
      </button>
      {confirming ? (
        <ConfirmDialog
          title="Delete assessment?"
          message={`"${name}" will be permanently removed from your assessment history.`}
          busy={busy}
          onCancel={() => setConfirming(false)}
          onConfirm={() => void remove()}
        />
      ) : null}
    </>
  );
}
