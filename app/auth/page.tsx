"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function AuthPage() {
  const supabase = createClient();

  const [nickname, setNickname] = useState("");
  const [password, setPassword] = useState("");
  const [isRegister, setIsRegister] = useState(true);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    setMessage("");

    const cleanNickname = nickname.trim().toLowerCase();

    if (cleanNickname.length < 3) {
      setMessage("Nickname en az 3 karakter olmalı.");
      return;
    }

    if (password.length < 6) {
      setMessage("Parola en az 6 karakter olmalı.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          nickname: cleanNickname,
          password,
          action: isRegister ? "register" : "login",
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setMessage(`❌ ${result.error}`);
        return;
      }

      setMessage(
        isRegister
          ? "🟢 Hesabın oluşturuldu!"
          : "🟢 Giriş başarılı!"
      );

      if (!isRegister) {
        window.location.href = "/";
      }
    } catch {
      setMessage("❌ Bir bağlantı hatası oluştu.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-black text-white p-6">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-white/5 backdrop-blur-xl p-8">
        <h1 className="text-3xl font-bold text-center">
          FUTBOLCUYU BUL
        </h1>

        <p className="text-center text-white/50 mt-2 mb-8">
          {isRegister ? "Hesabını oluştur" : "Hesabına giriş yap"}
        </p>

        <input
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          placeholder="Nickname"
          className="w-full rounded-xl bg-white/10 border border-white/10 px-4 py-3 mb-4 outline-none"
        />

        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Parola"
          className="w-full rounded-xl bg-white/10 border border-white/10 px-4 py-3 mb-5 outline-none"
        />

        <button
          onClick={handleSubmit}
          disabled={loading}
          className="w-full rounded-xl bg-green-500 py-3 font-bold text-black hover:bg-green-400 transition"
        >
          {loading
            ? "BEKLE..."
            : isRegister
              ? "KAYIT OL"
              : "GİRİŞ YAP"}
        </button>

        {message && (
          <p className="text-center mt-5 text-sm text-white/80">
            {message}
          </p>
        )}

        <button
          onClick={() => {
            setIsRegister(!isRegister);
            setMessage("");
          }}
          className="w-full mt-5 text-sm text-white/50 hover:text-white"
        >
          {isRegister
            ? "Zaten hesabın var mı? Giriş yap"
            : "Hesabın yok mu? Kayıt ol"}
        </button>
      </div>
    </main>
  );
}
