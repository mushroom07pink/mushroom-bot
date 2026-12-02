"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Loader2 } from "lucide-react";
import { MushroomLogo } from "@/components/MushroomLogo";

export default function LoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid password");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#F6F4EF]">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-[26px] bg-white/90 border border-black/10 shadow-lg p-7 space-y-5"
      >
        <div className="flex flex-col items-center text-center gap-2">
          <MushroomLogo className="w-12 h-12" />
          <h1 className="text-xl font-bold text-[#171923]">Mushroom Bot Studio</h1>
          <p className="text-xs text-[#606776]">团队专属工作台 · 请输入访问密码</p>
        </div>

        <div className="space-y-2">
          <div className="relative">
            <Lock className="w-4 h-4 text-[#606776] absolute left-3.5 top-3" />
            <input
              type="password"
              required
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Team Access Password"
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#F8F7F4] border border-black/10 text-sm focus:outline-none focus:ring-2 focus:ring-black/20"
            />
          </div>
          {error && <p className="text-xs text-red-600">{error}</p>}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 rounded-xl bg-[#171923] hover:opacity-90 disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2"
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          登录进入工作台
        </button>
      </form>
    </div>
  );
}
