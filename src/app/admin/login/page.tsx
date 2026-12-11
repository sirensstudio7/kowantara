"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

const PUBLIC_SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:4949";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@kowantaranews.com");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Login gagal");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#fafafa] px-4">
      <div className="w-full max-w-md border border-[#e5e5e5] bg-white p-8 shadow-sm">
        <div className="text-center">
          <a
            href={PUBLIC_SITE_URL}
            className="font-masthead text-4xl font-black tracking-tight text-[#111111]"
          >
            Kowantara
          </a>
          <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#737373]">
            Masuk CMS Redaksi
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#111111]">
              Email Admin
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-[#e5e5e5] px-3.5 py-2.5 text-sm outline-none focus:border-[#111111]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#111111]">
              Password
            </label>
            <input
              type="password"
              required
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan password admin"
              className="w-full border border-[#e5e5e5] px-3.5 py-2.5 text-sm outline-none focus:border-[#111111]"
            />
          </div>

          {error && (
            <p className="border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 bg-[#111111] py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-white hover:opacity-90 disabled:opacity-50"
          >
            {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {loading ? "Memverifikasi..." : "Masuk ke CMS"}
          </button>
        </form>

        <div className="mt-6 border-t border-[#e5e5e5] pt-4 text-center">
          <a
            href={PUBLIC_SITE_URL}
            className="text-xs text-[#737373] hover:text-[#111111] hover:underline"
          >
            ← Kembali ke Kowantara News
          </a>
        </div>
      </div>
    </div>
  );
}
