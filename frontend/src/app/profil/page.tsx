"use client";

import { apiFetch } from "@/lib/api-client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/app/components/app-shell";
import ProfileForm from "./profile-form";

type User = { name: string; email: string; role: string; department: { name: string } | null; pageAccess: string[] };
export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { let live = true; void apiFetch("/api/auth/me", { credentials: "include" }).then(async response => { if (response.status === 401) { router.replace("/login"); return; } const data = await response.json(); if (!response.ok) throw new Error(data.error ?? "Profil gagal dimuat."); if (live) setUser(data); }).catch(cause => { if (live) setError(cause instanceof Error ? cause.message : "Profil gagal dimuat."); }); return () => { live = false; }; }, [router]);
  if (error) return <p className="form-error">{error}</p>;
  if (!user) return <p className="empty-state">Memuat profil…</p>;
  return <AppShell user={{ name: user.name, role: user.role, department: user.department?.name ?? null, pageAccess: user.pageAccess }}><div className="page-content"><div className="page-title"><div><h1>Profil</h1><p>Perbarui nama dan keamanan akun Anda.</p></div></div><ProfileForm user={{ name: user.name, email: user.email, department: user.department?.name ?? null, role: user.role }}/></div></AppShell>;
}
