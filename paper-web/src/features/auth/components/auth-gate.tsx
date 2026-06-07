"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { changePassword, getMe, type AuthUser } from "@/features/auth/auth.api";
import { PageLoadingView } from "@/components/layout/page-loading-view";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    void getMe().then(({ user: current }) => setUser(current)).catch(() => router.replace("/login"));
  }, [router]);

  if (!user) return <div className="min-h-screen bg-[#0D0D0D]"><PageLoadingView view={{ type: "home" }} /></div>;

  return (
    <>
      {children}
      {user.mustChangePassword ? <ChangePasswordModal /> : null}
    </>
  );
}

function ChangePasswordModal() {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const canSubmit = newPassword.length >= 8 && newPassword === confirmation && newPassword !== currentPassword;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    try {
      await changePassword(currentPassword, newPassword);
      router.replace("/login");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Nao foi possivel alterar a senha.");
    }
  }

  return (
    <div className="fixed inset-0 z-[200] grid place-items-center bg-black/70 px-4 backdrop-blur-[2px]">
      <form className="w-full max-w-[420px] rounded-lg border border-[#303030] bg-[#161616] shadow-2xl shadow-black/70" onSubmit={handleSubmit}>
        <div className="border-b border-[#252525] px-5 py-4">
          <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-[#666]">Primeiro acesso</p>
          <h2 className="mt-1 text-[15px] font-medium text-white">Crie uma nova senha</h2>
          <p className="mt-2 text-[11px] leading-relaxed text-[#777]">A senha temporaria precisa ser substituida antes de continuar.</p>
        </div>
        <div className="grid gap-4 p-5 text-[11px] text-[#777]">
          <ModalPassword label="Senha atual" onChange={setCurrentPassword} value={currentPassword} />
          <ModalPassword label="Nova senha" onChange={setNewPassword} value={newPassword} />
          <ModalPassword label="Confirmar nova senha" onChange={setConfirmation} value={confirmation} />
          {error ? <p className="text-red-300">{error}</p> : null}
        </div>
        <div className="flex justify-end border-t border-[#252525] px-5 py-3">
          <button className="h-8 rounded-md border border-white/80 bg-white px-3 text-[12px] font-medium text-[#111] transition-colors hover:border-[#D7D7D7] hover:bg-[#D7D7D7] disabled:opacity-40" disabled={!canSubmit} type="submit">Alterar senha</button>
        </div>
      </form>
    </div>
  );
}

function ModalPassword({ label, onChange, value }: { label: string; onChange: (value: string) => void; value: string }) {
  return <label className="grid gap-1.5">{label}<input className="h-9 rounded-md border border-[#292929] bg-[#101010] px-3 text-[13px] text-white outline-none focus:border-[#4A4A4A]" minLength={8} onChange={(event) => onChange(event.target.value)} type="password" value={value} /></label>;
}
