"use client";

import {
  Building2,
  Database,
  Eye,
  FileCode2,
  KeyRound,
  Link2,
  Lock,
  PanelsTopLeft,
  Pencil,
  ShieldCheck,
  Trash2,
  UserPlus,
  X,
  type LucideIcon,
} from "lucide-react";
import { FormEvent, useState } from "react";
import { createPortal } from "react-dom";

import { Button } from "@/components/ui/button";

type UserRole = "Desenvolvedor" | "Contribuidor" | "Colaborador";
type GeneralPermission = "Admin" | "Editor" | "Viewer";
type ScreenPermission = "Sistemas" | "APIs" | "Integracoes" | "Setores";
type ModalState =
  | { type: "create" }
  | { type: "permissions"; userId: string }
  | { type: "role"; userId: string }
  | { type: "password"; userId: string }
  | { type: "delete"; userId: string }
  | null;

type PlatformUser = {
  id: string;
  name: string;
  permissions: ScreenPermission[];
  role: UserRole;
  username: string;
};

const permissionOptions: { description: string; icon: LucideIcon; label: ScreenPermission }[] = [
  { description: "Documentacao de sistemas", icon: Database, label: "Sistemas" },
  { description: "Collections e endpoints", icon: FileCode2, label: "APIs" },
  { description: "Conexoes entre plataformas", icon: Link2, label: "Integracoes" },
  { description: "Areas e processos internos", icon: Building2, label: "Setores" },
];

const roles: UserRole[] = ["Desenvolvedor", "Contribuidor", "Colaborador"];
const generalPermissionIcons: Record<GeneralPermission, LucideIcon> = {
  Admin: ShieldCheck,
  Editor: Pencil,
  Viewer: Eye,
};
const initialUsers: PlatformUser[] = [
  {
    id: "1",
    name: "Henrique Alves",
    permissions: permissionOptions.map(({ label }) => label),
    role: "Desenvolvedor",
    username: "henrique",
  },
  {
    id: "2",
    name: "Marina Costa",
    permissions: ["Sistemas", "APIs", "Integracoes"],
    role: "Contribuidor",
    username: "marina.costa",
  },
  {
    id: "3",
    name: "Lucas Pereira",
    permissions: ["Setores"],
    role: "Colaborador",
    username: "lucas.pereira",
  },
];

export function UsersView() {
  const [users, setUsers] = useState(initialUsers);
  const [modal, setModal] = useState<ModalState>(null);
  const activeUser = modal && "userId" in modal ? users.find(({ id }) => id === modal.userId) ?? null : null;

  function handleCreate(user: Omit<PlatformUser, "id">) {
    setUsers((current) => [...current, { ...user, id: crypto.randomUUID() }]);
    setModal(null);
  }

  function handleTogglePermission(permission: ScreenPermission) {
    if (!activeUser) return;

    setUsers((current) =>
      current.map((user) =>
        user.id === activeUser.id
          ? {
              ...user,
              permissions: user.permissions.includes(permission)
                ? user.permissions.filter((item) => item !== permission)
                : [...user.permissions, permission],
            }
          : user
      )
    );
  }

  function handleUpdateRole(role: UserRole) {
    if (!activeUser) return;
    setUsers((current) =>
      current.map((user) =>
        user.id === activeUser.id
          ? {
              ...user,
              permissions: role === "Desenvolvedor" ? permissionOptions.map(({ label }) => label) : user.permissions,
              role,
            }
          : user
      )
    );
    setModal(null);
  }

  function handleDelete() {
    if (!activeUser) return;
    setUsers((current) => current.filter(({ id }) => id !== activeUser.id));
    setModal(null);
  }

  return (
    <>
      <section className="flex items-center justify-between gap-4">
        <h1 className="text-[26px] font-semibold leading-tight tracking-normal">Usuarios</h1>
        <Button
          onClick={() => setModal({ type: "create" })}
          variant="create"
        >
          <UserPlus className="size-3.5" />
          Criar usuário
        </Button>
      </section>

      <section className="overflow-hidden rounded-md border border-[#252525] bg-[#101010]">
        <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(120px,0.8fr)_100px_92px] items-center gap-4 border-b border-[#252525] px-4 py-2.5 text-[11px] uppercase tracking-wide text-[#666]">
          <span>Nome</span>
          <span>Username</span>
          <span>Cargo</span>
          <span>Permissoes</span>
          <span className="text-right">Acoes</span>
        </div>

        {users.map((user) => (
          <div
            className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(120px,0.8fr)_100px_92px] items-center gap-4 border-b border-[#252525] px-4 py-3 last:border-b-0"
            key={user.id}
          >
            <span className="truncate text-[13px] font-medium text-white">{user.name}</span>
            <span className="truncate text-[12px] text-[#8A8A8A]">@{user.username}</span>
            <div className="flex min-w-0 items-center gap-1">
              <span className="truncate text-[12px] text-[#A8A8A8]">{user.role}</span>
              <IconButton label={`Editar cargo de ${user.name}`} onClick={() => setModal({ type: "role", userId: user.id })}>
                <Pencil className="size-3" />
              </IconButton>
            </div>
            <div className="flex items-center gap-2 text-[#777]">
              <GeneralPermissionIcon role={user.role} />
              <span aria-label={`${user.permissions.length} telas permitidas`} title={`${user.permissions.length} telas permitidas`}>
                <PanelsTopLeft className="size-3.5" />
              </span>
            </div>
            <div className="flex items-center justify-end gap-1">
              <IconButton label={`Editar telas de ${user.name}`} onClick={() => setModal({ type: "permissions", userId: user.id })}>
                <PanelsTopLeft className="size-3.5" />
              </IconButton>
              <IconButton label={`Alterar senha de ${user.name}`} onClick={() => setModal({ type: "password", userId: user.id })}>
                <KeyRound className="size-3.5" />
              </IconButton>
              <IconButton destructive label={`Excluir ${user.name}`} onClick={() => setModal({ type: "delete", userId: user.id })}>
                <Trash2 className="size-3.5" />
              </IconButton>
            </div>
          </div>
        ))}
      </section>

      {modal && typeof document !== "undefined"
        ? createPortal(
            modal.type === "create" ? (
              <CreateUserModal onClose={() => setModal(null)} onCreate={handleCreate} />
            ) : activeUser && modal.type === "permissions" ? (
              <PermissionsModal onClose={() => setModal(null)} onToggle={handleTogglePermission} user={activeUser} />
            ) : activeUser && modal.type === "role" ? (
              <RoleModal onClose={() => setModal(null)} onSave={handleUpdateRole} user={activeUser} />
            ) : activeUser && modal.type === "password" ? (
              <PasswordModal onClose={() => setModal(null)} user={activeUser} />
            ) : activeUser && modal.type === "delete" ? (
              <DeleteModal onClose={() => setModal(null)} onDelete={handleDelete} user={activeUser} />
            ) : null,
            document.body
          )
        : null}
    </>
  );
}

function IconButton({
  children,
  destructive = false,
  label,
  onClick,
}: {
  children: React.ReactNode;
  destructive?: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      aria-label={label}
      className={
        destructive
          ? "grid size-7 place-items-center rounded-md text-red-300 transition-colors hover:bg-red-500/10 hover:text-red-200"
          : "grid size-7 place-items-center rounded-md text-[#8A8A8A] transition-colors hover:bg-[#242424] hover:text-white"
      }
      onClick={onClick}
      type="button"
    >
      {children}
    </button>
  );
}

function ModalShell({
  children,
  eyebrow,
  onClose,
  title,
}: {
  children: React.ReactNode;
  eyebrow: string;
  onClose: () => void;
  title: string;
}) {
  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center bg-black/60 px-4 py-8 backdrop-blur-[2px]" onMouseDown={onClose}>
      <div
        aria-modal="true"
        className="max-h-[calc(100vh-4rem)] w-full max-w-[500px] overflow-y-auto rounded-lg border border-[#303030] bg-[#161616] shadow-2xl shadow-black/70"
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
      >
        <div className="flex items-start justify-between border-b border-[#252525] px-5 py-4">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-[#666]">{eyebrow}</p>
            <h2 className="mt-1 text-[15px] font-medium text-white">{title}</h2>
          </div>
          <IconButton label="Fechar" onClick={onClose}>
            <X className="size-3.5" />
          </IconButton>
        </div>
        {children}
      </div>
    </div>
  );
}

function CreateUserModal({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (user: Omit<PlatformUser, "id">) => void;
}) {
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [role, setRole] = useState<UserRole>("Colaborador");
  const [permissions, setPermissions] = useState<ScreenPermission[]>([]);
  const effectivePermissions = role === "Desenvolvedor" ? permissionOptions.map(({ label }) => label) : permissions;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || !username.trim()) return;
    onCreate({ name: name.trim(), permissions: effectivePermissions, role, username: username.trim() });
  }

  function handleTogglePermission(permission: ScreenPermission) {
    if (role === "Desenvolvedor") return;
    setPermissions((current) =>
      current.includes(permission) ? current.filter((item) => item !== permission) : [...current, permission]
    );
  }

  return (
    <ModalShell eyebrow="Novo acesso" onClose={onClose} title="Adicionar usuario">
      <form onSubmit={handleSubmit}>
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <Field label="Nome">
            <input autoFocus onChange={(event) => setName(event.target.value)} placeholder="Nome completo" value={name} />
          </Field>
          <Field label="Username">
            <input onChange={(event) => setUsername(event.target.value)} placeholder="usuario" value={username} />
          </Field>
          <div className="sm:col-span-2">
            <p className="mb-2 text-[11px] text-[#777]">Cargo</p>
            <RoleSelector onChange={setRole} role={role} />
          </div>
          <div className="sm:col-span-2">
            <p className="mb-2 text-[11px] text-[#777]">Permissao geral</p>
            <GeneralPermissionCard permission={generalPermissionFor(role)} />
          </div>
          <div className="sm:col-span-2">
            <p className="mb-2 text-[11px] text-[#777]">Telas</p>
            <PermissionSelector
              locked={role === "Desenvolvedor"}
              onToggle={handleTogglePermission}
              permissions={effectivePermissions}
            />
          </div>
        </div>
        <ModalActions create onCancel={onClose} primary="Criar usuário" />
      </form>
    </ModalShell>
  );
}

function RoleModal({
  onClose,
  onSave,
  user,
}: {
  onClose: () => void;
  onSave: (role: UserRole) => void;
  user: PlatformUser;
}) {
  const [role, setRole] = useState(user.role);

  return (
    <ModalShell eyebrow={user.name} onClose={onClose} title="Editar cargo">
      <div className="p-5">
        <RoleSelector onChange={setRole} role={role} />
      </div>
      <ModalActions onCancel={onClose} onPrimary={() => onSave(role)} primary="Salvar cargo" />
    </ModalShell>
  );
}

function PermissionsModal({
  onClose,
  onToggle,
  user,
}: {
  onClose: () => void;
  onToggle: (permission: ScreenPermission) => void;
  user: PlatformUser;
}) {
  return (
    <ModalShell eyebrow={user.name} onClose={onClose} title="Permissoes">
      <div className="p-4">
        <div>
          <p className="mb-2 text-[11px] text-[#777]">Permissao geral</p>
          <GeneralPermissionCard permission={generalPermissionFor(user.role)} />
        </div>
        <div className="mt-4">
          <p className="mb-2 text-[11px] text-[#777]">Telas</p>
          <PermissionSelector
            locked={user.role === "Desenvolvedor"}
            onToggle={onToggle}
            permissions={user.role === "Desenvolvedor" ? permissionOptions.map(({ label }) => label) : user.permissions}
          />
        </div>
      </div>
      <ModalActions onCancel={onClose} primary="Concluir" />
    </ModalShell>
  );
}

function PasswordModal({ onClose, user }: { onClose: () => void; user: PlatformUser }) {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const canSubmit = password.length >= 6 && password === confirmation;

  return (
    <ModalShell eyebrow={user.name} onClose={onClose} title="Alterar senha">
      <form onSubmit={(event) => { event.preventDefault(); if (canSubmit) onClose(); }}>
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <Field label="Nova senha">
            <input autoFocus onChange={(event) => setPassword(event.target.value)} type="password" value={password} />
          </Field>
          <Field label="Confirmar senha">
            <input onChange={(event) => setConfirmation(event.target.value)} type="password" value={confirmation} />
          </Field>
          <p className="text-[11px] text-[#666] sm:col-span-2">Use pelo menos 6 caracteres.</p>
        </div>
        <ModalActions disabled={!canSubmit} onCancel={onClose} primary="Alterar senha" />
      </form>
    </ModalShell>
  );
}

function DeleteModal({ onClose, onDelete, user }: { onClose: () => void; onDelete: () => void; user: PlatformUser }) {
  return (
    <ModalShell eyebrow={user.name} onClose={onClose} title="Excluir usuario">
      <div className="px-5 py-6">
        <p className="text-[12px] text-[#888]">Voce esta excluindo</p>
        <p className="mt-2 text-[22px] font-bold leading-tight text-white">{user.name}</p>
        <p className="mt-1 text-[12px] text-[#777]">@{user.username}</p>
        <div className="my-5 h-px bg-[#252525]" />
        <p className="text-[12px] leading-relaxed text-[#888]">
          O acesso e todas as permissoes deste usuario serao removidos imediatamente.
        </p>
      </div>
      <ModalActions destructive onCancel={onClose} onPrimary={onDelete} primary="Excluir usuario" />
    </ModalShell>
  );
}

function GeneralPermissionCard({ permission }: { permission: GeneralPermission }) {
  const Icon = generalPermissionIcons[permission];

  return (
    <div className="flex items-center gap-3 rounded-md border border-[#292929] bg-[#121212] p-3">
      <span className="grid size-8 place-items-center text-[#888]">
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-medium text-white">{permission}</span>
        <span className="mt-0.5 block text-[11px] text-[#777]">Definida automaticamente pelo cargo</span>
      </span>
      <Lock className="size-3.5 text-[#666]" />
    </div>
  );
}

function GeneralPermissionIcon({ role }: { role: UserRole }) {
  const permission = generalPermissionFor(role);
  const Icon = generalPermissionIcons[permission];

  return (
    <span aria-label={`Permissao geral: ${permission}`} title={permission}>
      <Icon className="size-3.5" />
    </span>
  );
}

function RoleSelector({ onChange, role }: { onChange: (role: UserRole) => void; role: UserRole }) {
  return (
    <div className="grid gap-1.5">
      {roles.map((option) => {
        const permission = generalPermissionFor(option);
        const Icon = generalPermissionIcons[permission];

        return (
          <button
            aria-pressed={role === option}
            className={
              role === option
                ? "flex items-center gap-3 rounded-md border border-[#484848] bg-[#202020] px-3 py-2.5 text-left"
                : "flex items-center gap-3 rounded-md border border-[#292929] bg-[#121212] px-3 py-2.5 text-left transition-colors hover:border-[#3A3A3A] hover:bg-[#181818]"
            }
            key={option}
            onClick={() => onChange(option)}
            type="button"
          >
            <Icon className={role === option ? "size-3.5 text-white" : "size-3.5 text-[#777]"} />
            <span className="min-w-0 flex-1">
              <span className={role === option ? "block text-[12px] font-medium text-white" : "block text-[12px] text-[#AAA]"}>{option}</span>
              <span className="mt-0.5 block text-[11px] text-[#666]">{roleDescription(option)}</span>
            </span>
            <span className="text-[10px] uppercase tracking-wide text-[#666]">{permission}</span>
          </button>
        );
      })}
    </div>
  );
}

function PermissionSelector({
  locked,
  onToggle,
  permissions,
}: {
  locked: boolean;
  onToggle: (permission: ScreenPermission) => void;
  permissions: ScreenPermission[];
}) {
  return (
    <div className="grid gap-2">
      {permissionOptions.map(({ description, icon: Icon, label }) => {
        const isActive = permissions.includes(label);

        return (
          <button
            aria-pressed={isActive}
            className={
              isActive
                ? "flex items-center gap-3 rounded-md border border-emerald-500/20 bg-emerald-500/[0.06] p-3 text-left transition-colors hover:border-emerald-500/35 disabled:cursor-not-allowed disabled:hover:border-emerald-500/20"
                : "flex items-center gap-3 rounded-md border border-[#292929] bg-[#121212] p-3 text-left transition-colors hover:border-[#3A3A3A] hover:bg-[#181818]"
            }
            disabled={locked}
            key={label}
            onClick={() => onToggle(label)}
            type="button"
          >
            <span className={isActive ? "grid size-8 place-items-center rounded-md bg-emerald-500/10 text-emerald-300" : "grid size-8 place-items-center rounded-md bg-[#202020] text-[#777]"}>
              <Icon className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className={isActive ? "block text-[13px] font-medium text-white" : "block text-[13px] font-medium text-[#B0B0B0]"}>{label}</span>
              <span className="mt-0.5 block text-[11px] text-[#666]">{description}</span>
            </span>
            {locked ? (
              <Lock className="size-3.5 text-[#777]" />
            ) : (
              <span className={isActive ? "relative h-5 w-9 rounded-full bg-emerald-500/70" : "relative h-5 w-9 rounded-full bg-[#303030]"}>
                <span className={isActive ? "absolute right-0.5 top-0.5 size-4 rounded-full bg-[#10251C] transition-all" : "absolute left-0.5 top-0.5 size-4 rounded-full bg-[#888] transition-all"} />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

function roleDescription(role: UserRole) {
  if (role === "Desenvolvedor") return "Permissao Admin. Administrador com acesso total.";
  if (role === "Contribuidor") return "Permissao Editor. Pode visualizar e editar as telas selecionadas.";
  return "Permissao Viewer. Pode apenas visualizar as telas selecionadas.";
}

function generalPermissionFor(role: UserRole): GeneralPermission {
  if (role === "Desenvolvedor") return "Admin";
  if (role === "Contribuidor") return "Editor";
  return "Viewer";
}

function Field({ children, label }: { children: React.ReactElement<{ className?: string }>; label: string }) {
  return (
    <label className="text-[11px] text-[#777]">
      {label}
      <span className="[&_input]:mt-1.5 [&_input]:h-9 [&_input]:w-full [&_input]:rounded-md [&_input]:border [&_input]:border-[#292929] [&_input]:bg-[#101010] [&_input]:px-3 [&_input]:text-[13px] [&_input]:text-white [&_input]:outline-none [&_input]:transition-colors [&_input]:placeholder:text-[#555] [&_input]:focus:border-[#4A4A4A]">
        {children}
      </span>
    </label>
  );
}

function ModalActions({
  create = false,
  destructive = false,
  disabled = false,
  onCancel,
  onPrimary,
  primary,
}: {
  create?: boolean;
  destructive?: boolean;
  disabled?: boolean;
  onCancel: () => void;
  onPrimary?: () => void;
  primary: string;
}) {
  return (
    <div className="flex justify-end gap-2 border-t border-[#252525] px-5 py-3">
      <button className="h-8 rounded-md px-3 text-[12px] text-[#888] transition-colors hover:bg-[#242424] hover:text-white" onClick={onCancel} type="button">
        Cancelar
      </button>
      {create ? (
        <Button disabled={disabled} onClick={onPrimary} type={onPrimary ? "button" : "submit"} variant="create">
          {primary}
        </Button>
      ) : (
        <button
          className={
            destructive
              ? "h-8 rounded-md bg-red-500/15 px-3 text-[12px] font-medium text-red-300 transition-colors hover:bg-red-500/25 disabled:opacity-40"
              : "h-8 rounded-md bg-[#6EA8FF] px-3 text-[12px] font-medium text-[#06111F] transition-colors hover:bg-[#8CBCFF] disabled:opacity-40"
          }
          disabled={disabled}
          onClick={onPrimary}
          type={onPrimary ? "button" : "submit"}
        >
          {primary}
        </button>
      )}
    </div>
  );
}
