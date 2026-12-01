"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ban } from "lucide-react";
import { Button } from "@/components/ui/button.jsx";
import { ConfirmDialog } from "@/components/ui/dialog.jsx";
import { useToast } from "@/components/ui/toast.jsx";

export function CandidateApplicationActions({ applicationId, canWithdraw }) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  if (!canWithdraw) return null;

  async function handleWithdraw() {
    setLoading(true);
    try {
      const res = await fetch(`/api/applications/${applicationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "WITHDRAW" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not withdraw application.");
      toast({ title: "Application Withdrawn", type: "success" });
      setOpen(false);
      router.refresh();
    } catch (err) {
      toast({ title: "Error", description: err.message, type: "error" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Ban className="h-4 w-4 text-rose-500" />
        Withdraw Application
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={handleWithdraw}
        title="Withdraw Application?"
        description="Once withdrawn, the recruiter will be notified and this application cannot be re-submitted for the same job."
        confirmLabel="Confirm Withdraw"
        loading={loading}
      />
    </>
  );
}
