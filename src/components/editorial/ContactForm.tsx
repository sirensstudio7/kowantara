"use client";

import React, { useState } from "react";
import { Send, CheckCircle2, Loader2 } from "lucide-react";

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [feedback, setFeedback] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("loading");
    setFeedback("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setState("error");
        setFeedback(data.error || "Gagal mengirim pesan.");
        return;
      }
      setState("done");
      setFeedback(data.message);
      setName("");
      setEmail("");
      setSubject("");
      setMessage("");
    } catch {
      setState("error");
      setFeedback("Gagal terhubung ke server. Silakan coba lagi.");
    }
  };

  return (
    <section className="mt-12 border-t border-[var(--border)] pt-10">
      <p className="editorial-kicker">Formulir Redaksi</p>
      <h2 className="mt-1 font-serif text-2xl font-bold text-[var(--ink)]">
        Kirim Pesan ke Redaksi
      </h2>
      <p className="mt-2 text-sm text-[var(--ink-secondary)]">
        Kirimkan siaran pers, hak jawab, koreksi berita, atau pertanyaan kerja
        sama langsung melalui formulir di bawah ini.
      </p>

      {state === "done" ? (
        <div className="mt-6 flex items-start gap-3 border border-emerald-300 bg-emerald-50 p-5 text-sm text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          <div>
            <p className="font-semibold">Pesan Terkirim</p>
            <p className="mt-0.5">{feedback}</p>
            <button
              type="button"
              onClick={() => setState("idle")}
              className="mt-3 text-xs font-semibold uppercase tracking-[0.1em] underline"
            >
              Kirim pesan lain
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[var(--ink)]">
                Nama Lengkap
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nama Anda"
                className="w-full border border-[var(--border)] bg-transparent px-3.5 py-2.5 text-sm text-[var(--ink)] outline-none focus:border-[var(--ink)]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[var(--ink)]">
                Alamat Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full border border-[var(--border)] bg-transparent px-3.5 py-2.5 text-sm text-[var(--ink)] outline-none focus:border-[var(--ink)]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[var(--ink)]">
              Subjek
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={160}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="mis. Siaran Pers / Pemasangan Iklan / Koreksi Berita"
              className="w-full border border-[var(--border)] bg-transparent px-3.5 py-2.5 text-sm text-[var(--ink)] outline-none focus:border-[var(--ink)]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[var(--ink)]">
              Isi Pesan
            </label>
            <textarea
              rows={5}
              required
              minLength={10}
              maxLength={3000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tulis pesan Anda secara lengkap..."
              className="w-full border border-[var(--border)] bg-transparent px-3.5 py-2.5 text-sm text-[var(--ink)] outline-none focus:border-[var(--ink)]"
            />
          </div>

          {state === "error" && (
            <p className="border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {feedback}
            </p>
          )}

          <button
            type="submit"
            disabled={state === "loading"}
            className="inline-flex items-center gap-2 bg-[var(--ink)] px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--bg)] transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {state === "loading" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            <span>{state === "loading" ? "Mengirim..." : "Kirim Pesan"}</span>
          </button>
        </form>
      )}
    </section>
  );
}
