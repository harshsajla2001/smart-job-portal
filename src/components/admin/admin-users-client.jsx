"use client";

import { useState } from "react";
import Link from "next/link";
import { ShieldBan, ShieldCheck, Eye } from "lucide-react";
import { Button } from "@/components/ui/button.jsx";
import { Card, CardContent } from "@/components/ui/card.jsx";
import { Input, Select } from "@/components/ui/input.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import { StatusBadge } from "@/components/ui/status-badge.jsx";
import { ConfirmDialog } from "@/components/ui/dialog.jsx";
import { useToast } from "@/components/ui/toast.jsx";
import { formatDate } from "@/lib/utils.js";

export function AdminUsersClient({ initialUsers, currentAdminId }) {
  const { toast } = useToast();
  const [users, setUsers] = useState(initialUsers || []);
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [targetUser, setTargetUser] = useState(null);
  const [busy, setBusy] = useState(false);

  const filtered = users.filter((u) => {
    if (roleFilter !== "ALL" && u.role !== roleFilter) return false;
    if (statusFilter !== "ALL" && u.accountStatus !== statusFilter) return false;
    if (q.trim()) {
      const needle = q.trim().toLowerCase();
      return u.name.toLowerCase().includes(needle) || u.email.toLowerCase().includes(needle);
    }
    return true;
  });

  async function toggleStatus() {
    if (!targetUser) return;
    setBusy(true);
    const nextStatus = targetUser.accountStatus === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    try {
      const res = await fetch(`/api/admin/users/${targetUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountStatus: nextStatus }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Action failed.");
      setUsers((prev) =>
        prev.map((u) => (u.id === targetUser.id ? { ...u, accountStatus: nextStatus } : u))
      );
      toast({ title: `User ${nextStatus === "SUSPENDED" ? "Suspended" : "Reactivated"}`, type: "success" });
      setTargetUser(null);
    } catch (err) {
      toast({ title: "Error", description: err.message, type: "error" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row gap-3">
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search users by name or email..."
          className="max-w-md"
        />
        <Select className="w-44" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
          <option value="ALL">All Roles</option>
          <option value="CANDIDATE">Candidates</option>
          <option value="RECRUITER">Recruiters</option>
          <option value="ADMIN">Admins</option>
        </Select>
        <Select className="w-44" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="SUSPENDED">Suspended</option>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/50 text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((u) => (
                <tr key={u.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <p className="font-semibold">{u.name}</p>
                    <p className="text-xs text-muted-foreground">{u.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="outline">{u.role}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={u.accountStatus} />
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {formatDate(u.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <Link href={`/admin/users/${u.id}`}>
                        <Button size="sm" variant="outline">
                          <Eye className="h-3.5 w-3.5" /> View
                        </Button>
                      </Link>
                      {u.role !== "ADMIN" && u.id !== currentAdminId && (
                        <Button
                          size="sm"
                          variant={u.accountStatus === "ACTIVE" ? "destructive" : "success"}
                          onClick={() => setTargetUser(u)}
                        >
                          {u.accountStatus === "ACTIVE" ? (
                            <><ShieldBan className="h-3.5 w-3.5" /> Suspend</>
                          ) : (
                            <><ShieldCheck className="h-3.5 w-3.5" /> Reactivate</>
                          )}
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={Boolean(targetUser)}
        onClose={() => setTargetUser(null)}
        onConfirm={toggleStatus}
        title={
          targetUser?.accountStatus === "ACTIVE"
            ? `Suspend ${targetUser?.name}?`
            : `Reactivate ${targetUser?.name}?`
        }
        description={
          targetUser?.accountStatus === "ACTIVE"
            ? "Suspended users will immediately lose access to sessions and protected actions."
            : "This account will be restored to ACTIVE status."
        }
        confirmLabel={targetUser?.accountStatus === "ACTIVE" ? "Suspend User" : "Reactivate User"}
        variant={targetUser?.accountStatus === "ACTIVE" ? "destructive" : "success"}
        loading={busy}
      />
    </div>
  );
}
