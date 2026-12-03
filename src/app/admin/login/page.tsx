import React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { isFirebaseWebConfigured } from "@/lib/firebase/config";
import { isFirebaseServerReady } from "@/lib/firebase/admin";
import { getServerDictionary } from "@/lib/i18n/server";
import { AdminLoginClient } from "@/components/admin/AdminLoginClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getServerDictionary();
  return {
    title: `${dict.admin.login.portalTitle} | ${dict.common.brandName}`,
    description: dict.admin.login.portalSubtitle,
  };
}

export default async function AdminLoginPage() {
  const session = await getAdminSession();
  if (session) {
    redirect("/admin");
  }

  const firebaseAuthEnabled =
    isFirebaseWebConfigured() && isFirebaseServerReady();

  return <AdminLoginClient firebaseAuthEnabled={firebaseAuthEnabled} />;
}
