"use client";

import { apiFetch } from "@/lib/api-client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/app/components/app-shell";
import MeetingRequestForm from "./meeting-request-form";
type User={name:string;role:string;department:{name:string}|null;pageAccess:string[]};
export default function RequestPage(){const router=useRouter();const[user,setUser]=useState<User|null>(null);const[error,setError]=useState("");useEffect(()=>{let live=true;void apiFetch("/api/auth/me",{credentials:"include"}).then(async response=>{if(response.status===401){router.replace("/login");return}const data=await response.json();if(!response.ok)throw new Error(data.error??"Sesi gagal diperiksa.");if(live)setUser(data)}).catch(cause=>{if(live)setError(cause instanceof Error?cause.message:"Pengajuan gagal dimuat.")});return()=>{live=false}},[router]);if(error)return <p className="form-error">{error}</p>;if(!user)return <p className="empty-state">Memuat halaman…</p>;const canSubmit=user.role==="ADMIN"||user.role==="ORGANIZER"&&(user.pageAccess.includes("__custom__")?user.pageAccess.includes("pengajuan"):true);return <AppShell user={{name:user.name,role:user.role,department:user.department?.name??null,pageAccess:user.pageAccess}}><div className="page-content"><div className="page-title"><div><h1>Pengajuan Rapat</h1><p>Ajukan jadwal rapat dan kebutuhan peserta, ruang, serta konsumsi.</p></div></div>{!canSubmit?<section className="panel"><h2>Akses lihat saja</h2><p>Akses pengajuan diatur oleh Super User untuk akun sekretariat yang ditunjuk.</p><a className="secondary-button" href="/kalender-rapat/">Buka Kalender Rapat</a></section>:<MeetingRequestForm/>}</div></AppShell>}
