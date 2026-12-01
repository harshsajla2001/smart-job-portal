"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button.jsx";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.jsx";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [status, setStatus] = useState(token ? "verifying" : "idle");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token) return;
    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        const json = await res.json();
        if (res.ok) {
          setStatus("success");
          setMessage(json.data?.message || "Email verified successfully.");
        } else {
          setStatus("error");
          setMessage(json.error || "Verification failed.");
        }
      })
      .catch(() => {
        setStatus("error");
        setMessage("Network error while verifying email.");
      });
  }, [token]);

  return (
    <Card className="shadow-card text-center">
      <CardHeader>
        <CardTitle>Email Verification</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {status === "verifying" && (
          <p className="text-sm text-muted-foreground">Verifying your email address...</p>
        )}
        {status === "success" && (
          <div className="space-y-3">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
            <p className="text-sm font-medium">{message}</p>
            <Link href="/login"><Button className="w-full">Continue to SmartHire</Button></Link>
          </div>
        )}
        {status === "error" && (
          <div className="space-y-3">
            <AlertCircle className="mx-auto h-10 w-10 text-rose-600" />
            <p className="text-sm text-rose-600">{message}</p>
            <Link href="/login"><Button variant="outline" className="w-full">Back to Login</Button></Link>
          </div>
        )}
        {status === "idle" && (
          <p className="text-sm text-muted-foreground">
            Open your verification link from your email or dashboard settings.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-muted-foreground">Loading...</div>}>
      <VerifyEmailContent />
    </Suspense>
  );
}
