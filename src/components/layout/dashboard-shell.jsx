"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Briefcase,
  LayoutDashboard,
  User,
  FileText,
  Search,
  Bookmark,
  ClipboardList,
  Bell,
  Settings,
  Building2,
  PlusCircle,
  Users,
  ShieldCheck,
  Activity,
  LogOut,
  Menu,
  X,
  ExternalLink,
} from "lucide-react";
import { ThemeToggle } from "@/components/ui/theme-toggle.jsx";
import { NotificationBell } from "./notification-bell.jsx";
import { cn } from "@/lib/utils.js";

const NAV_CONFIG = {
  CANDIDATE: [
    { href: "/candidate/dashboard", label: "Overview", icon: "dashboard" },
    { href: "/candidate/profile", label: "My Profile", icon: "user" },
    { href: "/candidate/resumes", label: "Resumes & Skills", icon: "resume" },
    { href: "/candidate/jobs", label: "Find Jobs", icon: "search" },
    { href: "/candidate/saved-jobs", label: "Saved Jobs", icon: "bookmark" },
    { href: "/candidate/applications", label: "Applications", icon: "apps" },
    { href: "/candidate/notifications", label: "Notifications", icon: "bell" },
    { href: "/candidate/settings", label: "Settings", icon: "settings" },
  ],
  RECRUITER: [
    { href: "/recruiter/dashboard", label: "Overview", icon: "dashboard" },
    { href: "/recruiter/company", label: "Company Profile", icon: "company" },
    { href: "/recruiter/jobs", label: "Manage Jobs", icon: "jobs" },
    { href: "/recruiter/jobs/new", label: "Post New Job", icon: "plus" },
    { href: "/recruiter/notifications", label: "Notifications", icon: "bell" },
    { href: "/recruiter/settings", label: "Settings", icon: "settings" },
  ],
  ADMIN: [
    { href: "/admin/dashboard", label: "Platform Overview", icon: "dashboard" },
    { href: "/admin/users", label: "Users & Recruiters", icon: "users" },
    { href: "/admin/jobs", label: "Job Moderation", icon: "jobs" },
    { href: "/admin/companies", label: "Companies", icon: "company" },
    { href: "/admin/applications", label: "Applications", icon: "apps" },
    { href: "/admin/audit-logs", label: "Audit Logs", icon: "audit" },
    { href: "/admin/settings", label: "Settings", icon: "settings" },
  ],
};

const ICONS = {
  dashboard: LayoutDashboard,
  user: User,
  resume: FileText,
  search: Search,
  bookmark: Bookmark,
  apps: ClipboardList,
  bell: Bell,
  settings: Settings,
  company: Building2,
  jobs: Briefcase,
  plus: PlusCircle,
  users: Users,
  audit: Activity,
  shield: ShieldCheck,
};

export function DashboardShell({ user, title, subtitle, actions, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = NAV_CONFIG[user?.role] || [];

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-5">
        <Link href="/" className="flex items-center gap-2.5 font-bold text-base">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Briefcase className="h-4 w-4" />
          </span>
          <span>
            Smart<span className="text-primary">Hire</span>
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden rounded-lg p-1 text-muted-foreground hover:bg-muted"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4 py-3 border-b border-sidebar-border">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {user?.role} Portal
        </p>
        <p className="mt-0.5 truncate text-sm font-medium text-foreground">{user?.name}</p>
        <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {navItems.map((item) => {
          const Icon = ICONS[item.icon] || LayoutDashboard;
          const active =
            pathname === item.href ||
            (item.href !== "/recruiter/jobs" &&
              item.href !== "/admin/dashboard" &&
              item.href !== "/candidate/dashboard" &&
              pathname.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setSidebarOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-sidebar-border p-3 space-y-1">
        <Link
          href="/jobs"
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <ExternalLink className="h-4 w-4" />
          Public Job Board
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-sidebar-border bg-sidebar">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-sidebar border-r border-sidebar-border z-10">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-card/85 px-4 sm:px-6 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              {title && (
                <h1 className="truncate text-base sm:text-lg font-semibold text-foreground">
                  {title}
                </h1>
              )}
              {subtitle && (
                <p className="hidden sm:block truncate text-xs text-muted-foreground">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {actions}
            <ThemeToggle />
            <NotificationBell role={user?.role} />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
