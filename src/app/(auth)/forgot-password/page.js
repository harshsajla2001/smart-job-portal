"use client";

import { useState } from "react";
import Link from "next/link";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button.jsx";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.jsx";
import { Input, Label } from "@/components/ui/input.jsx";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [devPreviewUrl, setDevPreviewUrl] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setDevPreviewUrl(null);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const json = await res.json();
      setMessage(json.data?.message || json.error);
      if (json.data?.devPreviewUrl) {
        setDevPreviewUrl(json.data.devPreviewUrl);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle className="text-2xl">Forgot Password</CardTitle>
        <CardDescription>
          Enter your registered email to receive a one-time password reset link.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {message && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
            {message}
          </div>
        )}

        {devPreviewUrl && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs space-y-1.5 text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
            <p className="font-semibold">Development Email Mode (SMTP not configured)</p>
            <p>Use this one-time reset link for local testing:</p>
            <Link href={devPreviewUrl} className="block break-all font-mono text-primary underline">
              {devPreviewUrl}
            </Link>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="email" required>Email Address</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            <KeyRound className="h-4 w-4" />
            {loading ? "Sending reset link..." : "Send Reset Link"}
          </Button>
        </form>

        <div className="border-t border-border pt-4 text-center text-sm">
          <Link href="/login" className="text-primary font-medium hover:underline">
            Back to Sign In
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
