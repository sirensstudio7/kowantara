"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { Download, Trash2 } from "lucide-react";

interface SubscriberItem {
  id: string;
  email: string;
  name?: string | null;
  status: string;
  createdAt: string;
}

export default function AdminSubscribersPage() {
  const [subscribers, setSubscribers] = useState<SubscriberItem[]>([]);

  const load = async () => {
    const res = await fetch("/api/admin/subscribers");
    if (res.ok) {
      const data = await res.json();
      setSubscribers(data.subscribers || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus pelanggan ini?")) return;
    await fetch(`/api/admin/subscribers?id=${id}`, { method: "DELETE" });
    setSubscribers((prev) => prev.filter((s) => s.id !== id));
  };

  return (
    <AdminShell
      title="Pelanggan Buletin"
      subtitle="Daftar pembaca yang mendaftar melalui tombol Berlangganan di situs."
      actions={
        <button
          type="button"
          onClick={() => {
            window.location.href = "/api/admin/subscribers?format=csv";
          }}
          className="inline-flex items-center gap-2 bg-[#111111] px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-white"
        >
          <Download className="h-3.5 w-3.5" /> Ekspor CSV
        </button>
      }
    >
      <div className="border border-[#e5e5e5] bg-white">
        {subscribers.length === 0 ? (
          <p className="py-16 text-center text-sm text-[#737373]">
            Belum ada pelanggan buletin yang terdaftar.
          </p>
        ) : (
          <div className="divide-y divide-[#efefef]">
            {subscribers.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between gap-4 px-5 py-3.5 text-sm"
              >
                <div>
                  <p className="font-medium text-[#111111]">{s.email}</p>
                  <p className="text-xs text-[#737373]">
                    {s.name || "Tanpa nama"} · Daftar{" "}
                    {new Date(s.createdAt).toLocaleDateString("id-ID")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(s.id)}
                  className="text-red-600 hover:opacity-75"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
