"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function ResetPasswordPage() {
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [recoveryReady, setRecoveryReady] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setRecoveryReady(true);
        setChecking(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    if (!recoveryReady) {
      setMessage("Please open the password reset link sent to your email.");
      return;
    }

    if (password.length < 6) {
      setMessage("Your password must contain at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("The passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password,
      });

      if (error) throw error;

      const { error: signOutError } = await supabase.auth.signOut();

      if (signOutError) throw signOutError;

      router.replace("/login?password-reset=success");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to update your password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#101b33] px-4 py-10">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#5578f6] text-2xl text-white">
            🔑
          </div>

          <h1 className="text-2xl font-bold text-[#202b40]">
            Reset your password
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Create a new password for your My Study OS account.
          </p>
        </div>

        {checking ? (
          <p className="py-4 text-center text-sm text-gray-500">
            Verifying your reset link...
          </p>
        ) : !recoveryReady ? (
          <div className="space-y-4">
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              This reset link is invalid, expired, or has already been used.
              Please request a new one.
            </p>

            <button
              type="button"
              onClick={() => router.replace("/forgot-password")}
              className="w-full rounded-xl bg-[#5578f6] px-4 py-3 font-semibold text-white hover:bg-[#4265df]"
            >
              Request a new reset link
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                New password
              </label>

              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter new password"
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-[#5578f6]"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Confirm new password
              </label>

              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-[#5578f6]"
              />
            </div>

            {message && (
              <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#5578f6] px-4 py-3 font-semibold text-white hover:bg-[#4265df] disabled:opacity-60"
            >
              {loading ? "Updating..." : "Update password"}
            </button>
          </form>
        )}

        <p className="mt-8 text-center text-xs text-gray-400">
          My Study OS · Your learning, organised.
        </p>
      </div>
    </main>
  );
}