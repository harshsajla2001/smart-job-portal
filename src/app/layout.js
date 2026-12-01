import "./globals.css";
import { ToastProvider } from "@/components/ui/toast.jsx";

export const metadata = {
  title: {
    default: "SmartHire — Smart Job Portal with Resume Analysis & Candidate Matching",
    template: "%s | SmartHire",
  },
  description:
    "Connect candidates and recruiters through structured profiles, multi-version resume management, and deterministic skill-based candidate matching.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen font-sans antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
