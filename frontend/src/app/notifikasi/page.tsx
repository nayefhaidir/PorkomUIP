"use client";

import { apiFetch } from "@/lib/api-client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/app/components/app-shell";
import NotificationsList from "./notifications-list";
type User={name:string;role:string;department:{name:string}|null;pageAccess:string[]};type Item={id:string;title:string;body:string;readAt:string|null;createdAt:string};
export default function NotificationsPage(){const router=useRouter();const[user,setUser]=useState<User|null>(null);const[data,setData]=useState<{items:Item[];total:number;unread:number}|null>(null);const[error,setError]=useState("");useEffect(()=>{let live=true;void Promise.all([apiFetch("/api/auth/me",{credentials:"include"}),apiFetch("/api/notifications?page=1&pageSize=50",{credentials:"include"})]).then(async([u,n])=>{if(u.status===401||n.status===401){router.replace("/login");return}const ud=await u.json(),nd=await n.json();if(!u.ok||!n.ok)throw new Error(ud.error??nd.error??"Notifikasi gagal dimuat.");if(live){setUser(ud);setData(nd)}}).catch(cause=>{if(live)setError(cause instanceof Error?cause.message:"Notifikasi gagal dimuat.")});return()=>{live=false}},[router]);if(error)return <p className="form-error">{error}</p>;if(!user||!data)return <p className="empty-state">Memuat notifikasi…</p>;return <AppShell user={{name:user.name,role:user.role,department:user.department?.name??null,pageAccess:user.pageAccess}}><div className="page-content"><div className="page-title"><div><h1>Notifikasi</h1><p>Pemberitahuan rapat dan aktivitas yang memerlukan perhatian.</p></div></div><NotificationsList items={data.items} total={data.total} unread={data.unread}/></div></AppShell>}
