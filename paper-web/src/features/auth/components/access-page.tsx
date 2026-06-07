"use client";

import Image from "next/image";
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff, KeyRound, LoaderCircle, LockKeyhole, LogIn, X, UserPlus } from "lucide-react";
import { FormEvent, useState } from "react";

import { forgotPassword, login, register } from "@/features/auth/auth.api";
import { cn } from "@/lib/utils/cn";

type AccessView = "welcome" | "login" | "register" | "forgot";
type SuccessModal = { description: string; title: string } | null;

export function AccessPage({ initialView = "welcome" }: { initialView?: AccessView }) {
  const [view, setView] = useState<AccessView>(initialView);
  const [direction, setDirection] = useState<"back" | "forward">("forward");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successModal, setSuccessModal] = useState<SuccessModal>(null);

  function navigate(next: AccessView) {
    const order: AccessView[] = ["welcome", "login", "forgot", "register"];
    setDirection(order.indexOf(next) > order.indexOf(view) ? "forward" : "back");
    setError("");
    setView(next);
    window.history.replaceState(null, "", next === "register" ? "/starter" : "/login");
  }

  async function handleLogin(values: { password: string; username: string }) {
    await login(values.username, values.password);
    window.location.assign("/");
  }

  async function submit(action: () => Promise<unknown>, success?: SuccessModal) {
    setError("");
    setIsSubmitting(true);
    try {
      await action();
      if (success) setSuccessModal(success);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Nao foi possivel concluir.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="grid min-h-screen bg-[#0D0D0D] text-white lg:grid-cols-[minmax(320px,20%)_minmax(0,80%)]">
      <section className="relative flex min-h-screen flex-col overflow-hidden border-r border-[#252525] bg-[#101010]">
        <header className="relative z-10 flex shrink-0 items-center px-6 py-6 sm:px-8 lg:px-6">
          <Brand />
        </header>

        <div
          className={cn(
            "flex w-full flex-1 items-start px-6 py-8 duration-500 ease-out animate-in fade-in sm:px-8 lg:px-6",
            direction === "forward" ? "slide-in-from-right-8" : "slide-in-from-left-8"
          )}
          key={view}
        >
          {view === "welcome" ? <Welcome onNavigate={navigate} /> : null}
          {view === "login" ? <LoginForm error={error} isSubmitting={isSubmitting} onBack={() => navigate("welcome")} onForgot={() => navigate("forgot")} onSubmit={(values) => submit(() => handleLogin(values))} /> : null}
          {view === "register" ? <RegisterForm error={error} isSubmitting={isSubmitting} onBack={() => navigate("welcome")} onSubmit={(values) => submit(() => register(values.name, values.username, values.password), { description: "Sua solicitacao foi encaminhada para a triagem dos administradores. Caso seja aprovada, sua senha inicial sera o seu username e devera ser alterada no primeiro acesso.", title: "Solicitacao enviada" })} /> : null}
          {view === "forgot" ? <ForgotForm error={error} isSubmitting={isSubmitting} onBack={() => navigate("login")} onSubmit={(username) => submit(() => forgotPassword(username), { description: "A equipe administrativa recebeu o aviso de recuperacao e entrara em contato para orientar a alteracao da sua senha.", title: "Pedido de recuperacao enviado" })} /> : null}
        </div>

        <footer className="relative z-10 shrink-0 px-6 py-6 sm:px-8 lg:px-6">
          <div className="mb-4 h-px bg-gradient-to-r from-[#303030] to-transparent" />
          <p className="flex items-center gap-2 text-[10px] uppercase tracking-[0.12em] text-[#555]">
            <LockKeyhole className="size-3" />
            Secured by Paper
          </p>
        </footer>
      </section>

      <section className="relative hidden min-h-screen overflow-hidden lg:block">
        <Image alt="" className="scale-[1.02] object-cover blur-[2px]" fill priority sizes="80vw" src="/start-page.jpg" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0D0D0D]/40 via-transparent to-black/15" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-black/10" />
      </section>

      {successModal ? (
        <SuccessDialog
          description={successModal.description}
          onClose={() => {
            setSuccessModal(null);
            navigate("welcome");
          }}
          title={successModal.title}
        />
      ) : null}
    </main>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-2">
      <Image alt="Paper" height={18} src="/logo.svg" width={18} />
      <span className="text-[13px] font-semibold">Paper</span>
    </div>
  );
}

function Welcome({ onNavigate }: { onNavigate: (view: AccessView) => void }) {
  return (
    <div className="w-full">
      <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#666]">Acesso ao workspace</p>
      <h1 className="mt-3 text-[30px] font-semibold leading-tight">Bem-vindo</h1>
      <p className="mt-3 max-w-sm text-[13px] leading-relaxed text-[#777]">Entre para acessar ou solicite seu primeiro acesso.</p>
      <div className="mt-8 grid gap-2">
        <PrimaryButton onClick={() => onNavigate("login")}><LogIn className="size-4" />Login<ArrowRight className="ml-auto size-3.5" /></PrimaryButton>
        <SecondaryButton onClick={() => onNavigate("register")}><UserPlus className="size-4" />Cadastre-se<ArrowRight className="ml-auto size-3.5" /></SecondaryButton>
      </div>
    </div>
  );
}

function LoginForm({ error, isSubmitting, onBack, onForgot, onSubmit }: FormProps<{ password: string; username: string }> & { onForgot: () => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  return (
    <AccessForm description="Use suas credenciais para continuar." error={error} icon={LogIn} onBack={onBack} onSubmit={(event) => { event.preventDefault(); void onSubmit({ password, username }); }} title="Login">
      <Field autoComplete="username" label="Username" onChange={setUsername} value={username} />
      <PasswordField autoComplete="current-password" label="Senha" onChange={setPassword} value={password} />
      <button className="w-fit text-[11px] text-[#777] transition-colors hover:text-white" onClick={onForgot} type="button">Esqueci minha senha</button>
      <PrimaryButton disabled={!username || !password || isSubmitting} type="submit">{isSubmitting ? <><LoaderCircle className="size-3.5 animate-spin" />Entrando...</> : <>Entrar<ArrowRight className="ml-auto size-3.5" /></>}</PrimaryButton>
    </AccessForm>
  );
}

function RegisterForm({ error, isSubmitting, onBack, onSubmit }: FormProps<{ name: string; password: string; username: string }>) {
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  return (
    <AccessForm description="Seu pedido sera analisado antes da liberacao." error={error} icon={UserPlus} onBack={onBack} onSubmit={(event) => { event.preventDefault(); void onSubmit({ name, password, username }); }} title="Solicitar acesso">
      <Field autoComplete="name" label="Nome" onChange={setName} value={name} />
      <Field autoComplete="username" label="Username" onChange={setUsername} value={username} />
      <PasswordField autoComplete="new-password" label="Senha" onChange={setPassword} value={password} />
      <p className="rounded-md border border-[#292929] bg-[#141414] p-3 text-[11px] leading-relaxed text-[#777]">A solicitacao passara pela triagem dos administradores. Caso aprovada, sua senha inicial sera o seu username e devera ser alterada no primeiro login.</p>
      <PrimaryButton disabled={!name || !username || password.length < 8 || isSubmitting} type="submit">{isSubmitting ? <><LoaderCircle className="size-3.5 animate-spin" />Enviando...</> : <>Solicitar acesso<ArrowRight className="ml-auto size-3.5" /></>}</PrimaryButton>
    </AccessForm>
  );
}

function ForgotForm({ error, isSubmitting, onBack, onSubmit }: FormProps<string>) {
  const [username, setUsername] = useState("");
  return (
    <AccessForm description="Avise a equipe responsavel para que ela entre em contato." error={error} icon={KeyRound} onBack={onBack} onSubmit={(event) => { event.preventDefault(); void onSubmit(username); }} title="Recuperar acesso">
      <Field autoComplete="username" label="Username" onChange={setUsername} value={username} />
      <PrimaryButton disabled={!username || isSubmitting} type="submit">{isSubmitting ? <><LoaderCircle className="size-3.5 animate-spin" />Enviando...</> : <>Enviar solicitacao<ArrowRight className="ml-auto size-3.5" /></>}</PrimaryButton>
    </AccessForm>
  );
}

type FormProps<T> = { error: string; isSubmitting: boolean; onBack: () => void; onSubmit: (value: T) => Promise<unknown> };

function AccessForm({ children, description, error, icon: Icon, onBack, onSubmit, title }: { children: React.ReactNode; description: string; error: string; icon: typeof LogIn; onBack: () => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void; title: string }) {
  return (
    <div className="w-full">
      <button className="mb-6 inline-flex items-center gap-1.5 text-[11px] text-[#777] transition-colors hover:text-white" onClick={onBack} type="button"><ArrowLeft className="size-3.5" />Voltar</button>
      <span className="grid size-9 place-items-center rounded-md border border-[#292929] bg-[#181818] text-[#8A8A8A]"><Icon className="size-4" /></span>
      <h1 className="mt-4 text-[24px] font-semibold">{title}</h1>
      <p className="mt-2 text-[12px] leading-relaxed text-[#777]">{description}</p>
      <form className="mt-7 grid gap-4" onSubmit={onSubmit}>
        {children}
        {error ? <p className="text-[11px] text-red-300">{error}</p> : null}
      </form>
    </div>
  );
}

function SuccessDialog({ description, onClose, title }: { description: string; onClose: () => void; title: string }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/65 px-4 backdrop-blur-[2px]" onMouseDown={onClose}>
      <div aria-modal="true" className="w-full max-w-[420px] rounded-lg border border-[#303030] bg-[#161616] shadow-2xl shadow-black/70" onMouseDown={(event) => event.stopPropagation()} role="dialog">
        <div className="flex items-start justify-between border-b border-[#252525] px-5 py-4">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-[#8A8A8A]">Concluido</p>
            <h2 className="mt-1 text-[15px] font-medium text-white">{title}</h2>
          </div>
          <button aria-label="Fechar" className="grid size-7 place-items-center rounded-md text-[#777] transition-colors hover:bg-[#242424] hover:text-white" onClick={onClose} type="button"><X className="size-3.5" /></button>
        </div>
        <div className="px-5 py-6">
          <span className="grid size-9 place-items-center rounded-md border border-white/15 bg-white/[0.04] text-[#D7D7D7]"><CheckCircle2 className="size-4" /></span>
          <p className="mt-4 text-[12px] leading-relaxed text-[#999]">{description}</p>
        </div>
        <div className="flex justify-end border-t border-[#252525] px-5 py-3">
          <PrimaryButton className="h-8" onClick={onClose} type="button">Entendi</PrimaryButton>
        </div>
      </div>
    </div>
  );
}

function Field({ autoComplete, label, onChange, value }: { autoComplete: string; label: string; onChange: (value: string) => void; value: string }) {
  return <label className="grid gap-1.5 text-[11px] text-[#777]">{label}<input autoComplete={autoComplete} className="h-9 rounded-md border border-[#292929] bg-[#0D0D0D] px-3 text-[13px] text-white outline-none transition-colors placeholder:text-[#555] focus:border-[#4A4A4A]" onChange={(event) => onChange(event.target.value)} value={value} /></label>;
}

function PasswordField({ autoComplete, label, onChange, value }: { autoComplete: string; label: string; onChange: (value: string) => void; value: string }) {
  const [visible, setVisible] = useState(false);
  return <label className="grid gap-1.5 text-[11px] text-[#777]">{label}<span className="relative"><input autoComplete={autoComplete} className="h-9 w-full rounded-md border border-[#292929] bg-[#0D0D0D] px-3 pr-9 text-[13px] text-white outline-none transition-colors focus:border-[#4A4A4A]" minLength={8} onChange={(event) => onChange(event.target.value)} type={visible ? "text" : "password"} value={value} /><button aria-label={visible ? "Ocultar senha" : "Mostrar senha"} className="absolute right-1 top-1 grid size-7 place-items-center text-[#666] hover:text-white" onClick={() => setVisible((current) => !current)} type="button">{visible ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}</button></span></label>;
}

function PrimaryButton({ children, className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className={cn("flex h-9 items-center gap-2 rounded-md border border-white/80 bg-white px-3 text-[12px] font-medium text-[#111] transition-colors hover:border-[#D7D7D7] hover:bg-[#D7D7D7] disabled:opacity-40", className)} {...props}>{children}</button>;
}

function SecondaryButton({ children, className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className={cn("flex h-9 items-center gap-2 rounded-md border border-white/15 bg-black/20 px-3 text-[12px] text-[#B7B7B7] transition-colors hover:border-white/30 hover:bg-white/[0.05] hover:text-white", className)} {...props}>{children}</button>;
}
