"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button.jsx";
import { Card, CardContent } from "@/components/ui/card.jsx";
import { EmptyState } from "@/components/ui/empty-state.jsx";
import { formatDate } from "@/lib/utils.js";

export function NotificationsClient({ initialItems }) {
  const [items, setItems] = useState(initialItems || []);

  async function markAll() {
    await fetch("/api/notifications", { method: "PATCH" });
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }

  async function markOne(id) {
    await fetch(`/api/notifications/${id}`, { method: "PATCH" });
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
  }

  const unread = items.filter((i) => !i.isRead).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {unread > 0 ? `${unread} unread notification(s)` : "All caught up"}
        </p>
        {unread > 0 && (
          <Button variant="outline" size="sm" onClick={markAll}>
            <CheckCheck className="h-4 w-4" />
            Mark All Read
          </Button>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="Updates about job applications, status changes, and platform alerts will appear here."
        />
      ) : (
        <div className="space-y-2.5">
          {items.map((n) => (
            <Card key={n.id} className={!n.isRead ? "border-primary/40 bg-primary/5" : ""}>
              <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {!n.isRead && <span className="h-2 w-2 rounded-full bg-primary" />}
                    <h3 className="text-sm font-semibold">{n.title}</h3>
                    <span className="text-xs text-muted-foreground">· {formatDate(n.createdAt)}</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{n.message}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {n.actionUrl && (
                    <Link href={n.actionUrl}>
                      <Button variant="outline" size="sm" onClick={() => !n.isRead && markOne(n.id)}>
                        Open
                      </Button>
                    </Link>
                  )}
                  {!n.isRead && (
                    <Button variant="ghost" size="sm" onClick={() => markOne(n.id)}>
                      Mark Read
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
