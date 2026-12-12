"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function AdminLogin({ defaultPin }: { defaultPin: boolean }) {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");

  return (
    <form
      className="mx-auto mt-16 max-w-xs space-y-3 rounded-2xl border border-soil/10 bg-white p-6"
      onSubmit={async (e) => {
        e.preventDefault();
        setError("");
        const response = await fetch("/api/admin/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pin }),
        });
        if (response.ok) router.refresh();
        else setError(((await response.json()) as { error: string }).error);
      }}
    >
      <h1 className="text-xl font-bold">Happy Leaf Admin</h1>
      <input
        type="password"
        required
        autoFocus
        value={pin}
        onChange={(e) => setPin(e.target.value)}
        aria-label="Admin PIN"
        placeholder="Admin PIN"
        className="w-full rounded-lg border border-soil/20 px-3 py-2"
      />
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {defaultPin && <p className="text-xs text-bronze">Using the local test PIN 1234. Set ADMIN_PIN before going live.</p>}
      <button type="submit" className="w-full cursor-pointer rounded-full bg-leaf py-2 font-semibold text-white">Sign in</button>
    </form>
  );
}
