"use client";

import { apiFetch } from "@/lib/api-client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/app/components/app-shell";
import AdminSettings from "./admin-settings";
import EmailSettings from "./email-settings";
type User = { name: string; role: string; department: { name: string } | null; pageAccess: string[] };
export default function SettingsPage() {
  const router = useRouter(); const [user, setUser] = useState<User | null>(null); const [error, setError] = useState("");
  useEffect(() => { let live = true; void apiFetch("/api/auth/me", { credentials: "include" }).then(async response => { if (response.status === 401) { router.replace("/login"); return; } const data = await response.json(); if (!response.ok) throw new Error(data.error ?? "Sesi gagal diperiksa."); if (live) setUser(data); }).catch(cause => { if (live) setError(cause instanceof Error ? cause.message : "Pengaturan gagal dimuat."); }); return () => { live = false; }; }, [router]);
  if (error) return <p className="form-error">{error}</p>; if (!user) return <p className="empty-state">Memuat pengaturan…</p>;
  return <AppShell user={{ name: user.name, role: user.role, department: user.department?.name ?? null, pageAccess: user.pageAccess }}><div className="page-content"><div className="page-title"><div><h1>Pengaturan Portal</h1><p>Konfigurasi akun dan hak akses, bidang, ruangan, kebijakan persetujuan, serta email otomatis.</p></div></div><AdminSettings role={user.role}/>{user.role === "ADMIN" && <EmailSettings/>}</div></AppShell>;
}
