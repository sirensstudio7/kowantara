"use client";

import React, { useState } from "react";
import { Check, ArrowUpRight } from "lucide-react";

export function FooterNewsletter() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setState("loading");
    setMsg("");
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setState("error");
        setMsg(data.error || "Gagal mendaftar.");
      } else {
        setState("done");
        setMsg("Terima kasih, Anda resmi berlangganan buletin Kowantara.");
        setEmail("");
      }
    } catch {
      setState("error");
      setMsg("Gagal terhubung ke server.");
    }
  };

  if (state === "done") {
    return (
      <div className="flex items-center gap-2 border-b border-emerald-500/40 pb-3 text-sm text-emerald-400">
        <Check className="h-4 w-4 shrink-0" />
        <span>{msg}</span>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-neutral-500">
        Buletin Harian
      </p>
      <p className="mt-2 font-serif text-xl leading-snug text-neutral-200">
        Laporan pilihan redaksi, langsung ke email Anda setiap pagi.
      </p>
      <div className="mt-5 flex items-center gap-3 border-b border-white/25 pb-2.5 transition-colors focus-within:border-white">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Masukkan alamat email Anda"
          className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-neutral-500"
        />
        <button
          type="submit"
          disabled={state === "loading"}
          className="group inline-flex shrink-0 items-center gap-1 text-xs font-semibold uppercase tracking-[0.14em] text-white transition-opacity hover:opacity-75 disabled:opacity-40"
        >
          <span>{state === "loading" ? "Mengirim" : "Langganan"}</span>
          <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </button>
      </div>
      {state === "error" && (
        <p className="mt-2 text-xs text-red-400">{msg}</p>
      )}
    </form>
  );
}
