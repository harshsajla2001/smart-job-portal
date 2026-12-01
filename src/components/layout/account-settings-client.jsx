"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, KeyRound, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button.jsx";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.jsx";
import { Input, Label } from "@/components/ui/input.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import { useToast } from "@/components/ui/toast.jsx";

export function AccountSettingsClient({ user }) {
  const { toast } = useToast();
  const [pwForm, setPwForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmNewPassword: "",
  });
  const [savingPw, setSavingPw] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [devVerifyUrl, setDevVerifyUrl] = useState(null);

  async function handlePasswordChange(e) {
    e.preventDefault();
    setSavingPw(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pwForm),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update password.");
      toast({ title: "Password Updated", type: "success" });
      setPwForm({ currentPassword: "", newPassword: "", confirmNewPassword: "" });
    } catch (err) {
      toast({ title: "Error", description: err.message, type: "error" });
    } finally {
      setSavingPw(false);
    }
  }

  async function sendVerification() {
    setVerifying(true);
    try {
      const res = await fetch("/api/auth/verify-email", { method: "POST", body: JSON.stringify({}) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to send verification link.");
      if (json.data?.devPreviewUrl) setDevVerifyUrl(json.data.devPreviewUrl);
      toast({ title: "Verification Link Generated", type: "success" });
    } catch (err) {
      toast({ title: "Error", description: err.message, type: "error" });
    } finally {
      setVerifying(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MailCheck className="h-5 w-5 text-primary" />
            Account &amp; Verification Status
          </CardTitle>
          <CardDescription>Manage your login email and verification state.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-4">
            <div>
              <p className="font-medium text-foreground">{user.email}</p>
              <p className="text-xs text-muted-foreground">Role: {user.role}</p>
            </div>
            {user.emailVerified ? (
              <Badge variant="success">
                <CheckCircle2 className="h-3.5 w-3.5" /> Email Verified
              </Badge>
            ) : (
              <Button size="sm" variant="outline" onClick={sendVerification} disabled={verifying}>
                {verifying ? "Generating..." : "Verify Email"}
              </Button>
            )}
          </div>

          {devVerifyUrl && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <p className="font-semibold">Development Mode Verification Link:</p>
              <Link href={devVerifyUrl} className="break-all font-mono text-primary underline">
                {devVerifyUrl}
              </Link>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-primary" />
            Change Password
          </CardTitle>
          <CardDescription>Update your password to keep your account secure.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePasswordChange} className="space-y-4">
            <div>
              <Label htmlFor="curPw" required>Current Password</Label>
              <Input
                id="curPw"
                type="password"
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                required
              />
            </div>
            <div>
              <Label htmlFor="newPw" required>New Password</Label>
              <Input
                id="newPw"
                type="password"
                value={pwForm.newPassword}
                onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                required
              />
            </div>
            <div>
              <Label htmlFor="confPw" required>Confirm New Password</Label>
              <Input
                id="confPw"
                type="password"
                value={pwForm.confirmNewPassword}
                onChange={(e) => setPwForm({ ...pwForm, confirmNewPassword: e.target.value })}
                required
              />
            </div>
            <Button type="submit" disabled={savingPw}>
              {savingPw ? "Updating..." : "Update Password"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
