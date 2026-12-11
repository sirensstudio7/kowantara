"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { Mail, MailOpen, Trash2, Reply, Loader2 } from "lucide-react";

interface MessageItem {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export default function AdminMessagesPage() {
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/messages");
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const toggleRead = async (m: MessageItem) => {
    await fetch(`/api/admin/messages/${m.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isRead: !m.isRead }),
    });
    setMessages((prev) =>
      prev.map((x) => (x.id === m.id ? { ...x, isRead: !m.isRead } : x))
    );
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus pesan ini?")) return;
    await fetch(`/api/admin/messages/${id}`, { method: "DELETE" });
    setMessages((prev) => prev.filter((x) => x.id !== id));
  };

  const unreadCount = messages.filter((m) => !m.isRead).length;

  return (
    <AdminShell
      title="Pesan Masuk Redaksi"
      subtitle={`Pesan dari formulir /kontak-kami (${unreadCount} belum dibaca).`}
    >
      <div className="border border-[#e5e5e5] bg-white">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-xs text-[#737373]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Memuat pesan...
          </div>
        ) : messages.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="font-serif text-lg font-bold text-[#111111]">
              Belum ada pesan masuk
            </p>
            <p className="mt-1 text-xs text-[#737373]">
              Pesan pembaca dari halaman /kontak-kami akan muncul di sini.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#efefef]">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`p-5 ${m.isRead ? "bg-white" : "bg-amber-50/40"}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      {!m.isRead && (
                        <span className="inline-block h-2 w-2 rounded-full bg-[#991b1b]" />
                      )}
                      <h3 className="font-serif text-lg font-bold text-[#111111]">
                        {m.subject}
                      </h3>
                    </div>
                    <p className="mt-0.5 text-xs text-[#737373]">
                      Dari <strong className="text-[#111111]">{m.name}</strong> (
                      {m.email}) ·{" "}
                      {new Date(m.createdAt).toLocaleString("id-ID")}
                    </p>
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-[#333333]">
                      {m.message}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <a
                      href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`}
                      className="inline-flex items-center gap-1 border border-[#e5e5e5] bg-white px-2.5 py-1.5 text-xs font-medium hover:border-[#111111]"
                    >
                      <Reply className="h-3.5 w-3.5" /> Balas
                    </a>
                    <button
                      type="button"
                      onClick={() => toggleRead(m)}
                      className="inline-flex items-center gap-1 border border-[#e5e5e5] bg-white px-2.5 py-1.5 text-xs font-medium hover:border-[#111111]"
                      title={m.isRead ? "Tandai belum dibaca" : "Tandai dibaca"}
                    >
                      {m.isRead ? (
                        <>
                          <Mail className="h-3.5 w-3.5" /> Belum Dibaca
                        </>
                      ) : (
                        <>
                          <MailOpen className="h-3.5 w-3.5" /> Tandai Dibaca
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(m.id)}
                      className="border border-[#e5e5e5] bg-white p-1.5 text-red-600 hover:bg-red-50"
                      title="Hapus"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
