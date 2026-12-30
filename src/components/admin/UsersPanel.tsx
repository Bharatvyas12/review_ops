"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/Toast";
import {
  IconCheck,
  IconClose,
  IconEye,
  IconInstagram,
  IconSearch,
  IconYoutube,
} from "@/components/ui/icons";
import { apiRequest } from "@/lib/api-client";
import { formatCurrency, formatDate } from "@/lib/format";

export type AdminUserCardItem = {
  id: string;
  zorshorId: string | null;
  fullName: string;
  email: string | null;
  phone: string | null;
  emailVerified: boolean;
  onboardingCompleted: boolean;
  instagramUsername: string | null;
  youtubeUsername: string | null;
  panNumber: string | null;
  accountLast4: string | null;
  ifscCode: string | null;
  totalOrders: number;
  paidAmount: number;
  createdAt: string;
};

type FilterMode = "all" | "verified" | "pending";

export function UsersPanel({ users }: { users: AdminUserCardItem[] }) {
  const router = useRouter();
  const toast = useToast();

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterMode>("all");
  const [editing, setEditing] = useState<AdminUserCardItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<AdminUserCardItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);

  const [editForm, setEditForm] = useState({
    fullName: "",
    phone: "",
    instagramUsername: "",
    youtubeUsername: "",
    emailVerified: false,
    onboardingCompleted: false,
  });

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return users.filter((u) => {
      const isComplete = u.emailVerified && u.onboardingCompleted;
      if (filter === "verified" && !isComplete) return false;
      if (filter === "pending" && isComplete) return false;
      if (!term) return true;
      return [
        u.zorshorId ?? "",
        u.fullName,
        u.email ?? "",
        u.phone ?? "",
        u.instagramUsername ?? "",
        u.youtubeUsername ?? "",
        u.panNumber ?? "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
  }, [users, query, filter]);

  function openEdit(user: AdminUserCardItem) {
    setEditForm({
      fullName: user.fullName,
      phone: user.phone ?? "",
      instagramUsername: user.instagramUsername ?? "",
      youtubeUsername: user.youtubeUsername ?? "",
      emailVerified: user.emailVerified,
      onboardingCompleted: user.onboardingCompleted,
    });
    setEditing(user);
  }

  async function saveEdit() {
    if (!editing) return;
    setSaving(true);
    try {
      await apiRequest(`/api/admin/users/${editing.id}`, {
        method: "PATCH",
        body: {
          fullName: editForm.fullName,
          phone: editForm.phone || null,
          instagramUsername: editForm.instagramUsername || null,
          youtubeUsername: editForm.youtubeUsername || null,
          emailVerified: editForm.emailVerified,
          onboardingCompleted: editForm.onboardingCompleted,
        },
      });
      toast.success("User updated", `${editForm.fullName} has been updated.`);
      setEditing(null);
      router.refresh();
    } catch (error) {
      toast.failure("Update failed", error instanceof Error ? error.message : undefined);
    } finally {
      setSaving(false);
    }
  }

  async function quickVerify(user: AdminUserCardItem, approve: boolean) {
    setVerifyingId(user.id);
    try {
      await apiRequest(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        body: {
          emailVerified: approve,
          onboardingCompleted: approve,
        },
      });
      toast.success(
        approve ? "User marked verified" : "User marked pending",
        `${user.fullName}'s status was updated.`,
      );
      router.refresh();
    } catch (error) {
      toast.failure("Could not update status", error instanceof Error ? error.message : undefined);
    } finally {
      setVerifyingId(null);
    }
  }

  async function handleDelete() {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      await apiRequest(`/api/admin/users/${confirmDelete.id}`, { method: "DELETE" });
      toast.success("User deleted", `${confirmDelete.fullName} was removed.`);
      setConfirmDelete(null);
      router.refresh();
    } catch (error) {
      toast.failure("Delete failed", error instanceof Error ? error.message : undefined);
    } finally {
      setDeleting(false);
    }
  }

  async function copyUserSummary(user: AdminUserCardItem) {
    const text = [
      `ID: ${user.zorshorId ?? user.id}`,
      `Name: ${user.fullName}`,
      `Phone: ${user.phone ?? "—"}`,
      `Email: ${user.email ?? "—"}`,
      `Instagram: ${user.instagramUsername ? `@${user.instagramUsername}` : "—"}`,
      `YouTube: ${user.youtubeUsername ? `@${user.youtubeUsername}` : "—"}`,
      `PAN: ${user.panNumber ?? "—"}`,
      `Bank: ${user.accountLast4 ? `••••${user.accountLast4} (${user.ifscCode ?? "—"})` : "—"}`,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Copied details", `${user.fullName}'s info copied to clipboard.`);
    } catch {
      toast.failure("Copy failed");
    }
  }

  return (
    <div className="space-y-5">
      {/* Search, filter & count bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-md flex-1">
          <IconSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ZorShour ID, name, email, phone, IG, PAN..."
            className="input pl-10"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ["all", `All (${users.length})`],
              [
                "verified",
                `Verified (${users.filter((u) => u.emailVerified && u.onboardingCompleted).length})`,
              ],
              [
                "pending",
                `Pending (${users.filter((u) => !(u.emailVerified && u.onboardingCompleted)).length})`,
              ],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                filter === key
                  ? "bg-slate-900 text-white dark:bg-brand-600"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
        Showing {filtered.length === 0 ? 0 : 1}–{filtered.length} of {users.length} registered user
        {users.length === 1 ? "" : "s"}
      </p>

      {filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            title="No users match"
            description={
              users.length === 0
                ? "Registered ZorShour users will appear here as cards."
                : "Try clearing the search query or filter."
            }
            icon="◍"
          />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((user) => {
            const isComplete = user.emailVerified && user.onboardingCompleted;
            const displayId = user.zorshorId ?? user.id.slice(0, 8).toUpperCase();

            return (
              <article
                key={user.id}
                className={`flex flex-col justify-between rounded-2xl border p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
                  isComplete
                    ? "border-slate-200/90 bg-white dark:border-white/10 dark:bg-slate-900"
                    : "border-rose-200 bg-rose-50/85 dark:border-rose-500/30 dark:bg-rose-950/25"
                }`}
              >
                {/* Top row: ZorShour ID + KYC Status */}
                <div className="flex items-center justify-between gap-2 text-xs">
                  <Link
                    href={`/admin/users/${user.id}`}
                    className="truncate font-mono font-bold text-indigo-600 hover:underline dark:text-indigo-400"
                    title={user.id}
                  >
                    {displayId}
                  </Link>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      isComplete
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
                        : "bg-rose-200/80 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200"
                    }`}
                  >
                    {isComplete ? "KYC Verified" : "Pending"}
                  </span>
                </div>

                {/* Avatar */}
                <div className="mt-3 flex justify-center">
                  <div
                    className={`flex h-16 w-16 items-center justify-center rounded-full ring-2 ${
                      isComplete
                        ? "bg-slate-100 text-slate-500 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700"
                        : "bg-white/90 text-rose-400 ring-rose-200 dark:bg-slate-900 dark:ring-rose-500/30"
                    }`}
                  >
                    <svg viewBox="0 0 24 24" className="h-9 w-9 fill-current" aria-hidden="true">
                      <path d="M12 12a4.2 4.2 0 1 0 0-8.4A4.2 4.2 0 0 0 12 12Zm0 2.2c-4 0-7.2 2.2-7.2 4.9 0 .5.4.9.9.9h12.6c.5 0 .9-.4.9-.9 0-2.7-3.2-4.9-7.2-4.9Z" />
                    </svg>
                  </div>
                </div>

                {/* Centered User Info */}
                <div className="mt-3 space-y-1 text-center">
                  <h3 className="truncate text-sm font-bold text-slate-900 dark:text-white">
                    {user.fullName}
                  </h3>

                  <div className="flex flex-wrap items-center justify-center gap-2 text-[11px]">
                    {user.instagramUsername ? (
                      <a
                        href={`https://instagram.com/${user.instagramUsername}`}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="inline-flex items-center gap-1 font-medium text-pink-600 hover:underline dark:text-pink-400"
                      >
                        <IconInstagram className="h-3 w-3" />@{user.instagramUsername}
                      </a>
                    ) : (
                      <span className="text-slate-400">IG: —</span>
                    )}
                    {user.youtubeUsername ? (
                      <a
                        href={`https://youtube.com/@${user.youtubeUsername}`}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="inline-flex items-center gap-1 font-medium text-red-600 hover:underline dark:text-red-400"
                      >
                        <IconYoutube className="h-3 w-3" />@{user.youtubeUsername}
                      </a>
                    ) : null}
                  </div>

                  <p className="font-mono text-xs font-medium text-slate-700 dark:text-slate-300">
                    {user.phone ?? "No phone"}
                  </p>
                  <p className="truncate text-xs text-slate-600 dark:text-slate-400" title={user.email ?? ""}>
                    {user.email ?? "No email"}
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    PAN:{" "}
                    <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                      {user.panNumber ?? "—"}
                    </span>
                    {user.accountLast4 ? ` · ••••${user.accountLast4}` : ""}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Register On: {formatDate(user.createdAt)}
                  </p>
                </div>

                {/* Action buttons row (matching reference photo toolbar) */}
                <div className="mt-3.5 flex items-center justify-center gap-1.5">
                  <Link
                    href={`/admin/users/${user.id}`}
                    title="View full profile & bank details"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-sky-600 text-white transition hover:bg-sky-700"
                  >
                    <IconEye className="h-4 w-4" />
                  </Link>

                  <button
                    type="button"
                    title="Delete user"
                    onClick={() => setConfirmDelete(user)}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md bg-rose-600 text-white transition hover:bg-rose-700"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4" aria-hidden="true">
                      <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>

                  <button
                    type="button"
                    title="Edit user details"
                    onClick={() => openEdit(user)}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md bg-slate-900 text-white transition hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4" aria-hidden="true">
                      <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5Z" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>

                  {isComplete ? (
                    <button
                      type="button"
                      title="Mark as pending"
                      disabled={verifyingId === user.id}
                      onClick={() => quickVerify(user, false)}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md bg-amber-500 text-white transition hover:bg-amber-600 disabled:opacity-50"
                    >
                      <IconClose className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      title="Approve / mark KYC verified"
                      disabled={verifyingId === user.id}
                      onClick={() => quickVerify(user, true)}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md bg-emerald-600 text-white transition hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <IconCheck className="h-4 w-4" />
                    </button>
                  )}

                  <button
                    type="button"
                    title="Copy user summary"
                    onClick={() => copyUserSummary(user)}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 transition hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4" aria-hidden="true">
                      <rect x="9" y="9" width="11" height="11" rx="2" />
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                    </svg>
                  </button>
                </div>

                {/* Footer summary */}
                <p className="mt-3 border-t border-slate-200/70 pt-2 text-center text-[11px] text-slate-500 dark:border-white/10 dark:text-slate-400">
                  Orders: {user.totalOrders} | Paid: {formatCurrency(user.paidAmount)}
                </p>
              </article>
            );
          })}
        </div>
      )}

      {/* Edit User Modal */}
      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title="Edit User"
        description={editing ? `Update details for ${editing.zorshorId ?? editing.fullName}` : undefined}
        size="sm"
        footer={
          <>
            <button type="button" onClick={() => setEditing(null)} className="btn-secondary">
              Cancel
            </button>
            <button type="button" onClick={saveEdit} disabled={saving} className="btn-primary">
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="label">Full Name</label>
            <input
              value={editForm.fullName}
              onChange={(e) => setEditForm((f) => ({ ...f, fullName: e.target.value }))}
              className="input"
            />
          </div>
          <div>
            <label className="label">Phone / WhatsApp</label>
            <input
              value={editForm.phone}
              onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))}
              className="input font-mono"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Instagram ID</label>
              <input
                value={editForm.instagramUsername}
                onChange={(e) => setEditForm((f) => ({ ...f, instagramUsername: e.target.value }))}
                className="input"
                placeholder="handle"
              />
            </div>
            <div>
              <label className="label">YouTube ID</label>
              <input
                value={editForm.youtubeUsername}
                onChange={(e) => setEditForm((f) => ({ ...f, youtubeUsername: e.target.value }))}
                className="input"
                placeholder="channel"
              />
            </div>
          </div>
          <div className="flex flex-col gap-2 pt-1 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={editForm.emailVerified}
                onChange={(e) => setEditForm((f) => ({ ...f, emailVerified: e.target.checked }))}
              />
              <span>Email Verified</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={editForm.onboardingCompleted}
                onChange={(e) => setEditForm((f) => ({ ...f, onboardingCompleted: e.target.checked }))}
              />
              <span>KYC / Onboarding Completed</span>
            </label>
          </div>
        </div>
      </Modal>

      {/* Delete Confirm Modal */}
      <Modal
        open={confirmDelete !== null}
        onClose={() => setConfirmDelete(null)}
        title="Delete User"
        description={
          confirmDelete
            ? `Permanently delete ${confirmDelete.fullName} (${confirmDelete.zorshorId ?? confirmDelete.email ?? "user"})? This cannot be undone.`
            : undefined
        }
        size="sm"
        footer={
          <>
            <button type="button" onClick={() => setConfirmDelete(null)} className="btn-secondary">
              Cancel
            </button>
            <button type="button" onClick={handleDelete} disabled={deleting} className="btn-danger">
              {deleting ? "Deleting..." : "Delete User"}
            </button>
          </>
        }
      >
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Their authentication login, profile, bank details, and orders will be removed.
        </p>
      </Modal>
    </div>
  );
}
