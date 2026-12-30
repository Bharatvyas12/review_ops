"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ApiClientError, apiRequest } from "@/lib/api-client";
import { IconCheck, IconInstagram, IconYoutube } from "@/components/ui/icons";

export function ProfileEditForm({
  initialFullName,
  initialPhone,
  initialInstagram,
  initialYoutube,
}: {
  initialFullName: string;
  initialPhone: string | null;
  initialInstagram: string | null;
  initialYoutube: string | null;
}) {
  const router = useRouter();
  const [form, setForm] = useState({
    fullName: initialFullName,
    phone: initialPhone ?? "",
    instagramUsername: initialInstagram ?? "",
    youtubeUsername: initialYoutube ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const update = (key: keyof typeof form) => (value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);

    try {
      await apiRequest("/api/user/profile", {
        body: {
          fullName: form.fullName,
          phone: form.phone,
          instagramUsername: form.instagramUsername || null,
          youtubeUsername: form.youtubeUsername || null,
        },
      });
      setSaved(true);
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof ApiClientError ? caught.message : "Could not update profile. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="zs-bezel">
      <form onSubmit={onSubmit} className="zs-bezel-core p-5 sm:p-6">
      <h2 className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
        Personal &amp; Social Details
      </h2>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        Keep your contact number and social handles up to date.
      </p>

      {saved ? (
        <p
          role="status"
          className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-[13px] font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200"
        >
          <IconCheck className="h-4 w-4" />
          Profile updated successfully.
        </p>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[13px] font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
        >
          {error}
        </p>
      ) : null}

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="profile-fullName" className="zs-label">
            Full Name
          </label>
          <input
            id="profile-fullName"
            required
            disabled={saving}
            value={form.fullName}
            onChange={(event) => update("fullName")(event.target.value)}
            className="zs-input"
          />
        </div>

        <div>
          <label htmlFor="profile-phone" className="zs-label">
            Phone / WhatsApp Number
          </label>
          <input
            id="profile-phone"
            type="tel"
            required
            disabled={saving}
            value={form.phone}
            onChange={(event) => update("phone")(event.target.value)}
            className="zs-input font-data"
          />
        </div>

        <div>
          <label htmlFor="profile-instagram" className="zs-label flex items-center gap-1.5">
            <IconInstagram className="h-3.5 w-3.5 text-pink-600" />
            Instagram ID <span className="text-xs font-normal text-slate-400">(Optional)</span>
          </label>
          <input
            id="profile-instagram"
            disabled={saving}
            value={form.instagramUsername}
            onChange={(event) => update("instagramUsername")(event.target.value)}
            className="zs-input"
            placeholder="yourhandle"
          />
        </div>

        <div>
          <label htmlFor="profile-youtube" className="zs-label flex items-center gap-1.5">
            <IconYoutube className="h-3.5 w-3.5 text-red-600" />
            YouTube ID <span className="text-xs font-normal text-slate-400">(Optional)</span>
          </label>
          <input
            id="profile-youtube"
            disabled={saving}
            value={form.youtubeUsername}
            onChange={(event) => update("youtubeUsername")(event.target.value)}
            className="zs-input"
            placeholder="yourchannel"
          />
        </div>
      </div>

      <button type="submit" disabled={saving} className="zs-btn-primary mt-5 w-full sm:w-auto sm:px-6">
        {saving ? "Saving..." : "Save Profile Changes"}
      </button>
    </form>
    </div>
  );
}
