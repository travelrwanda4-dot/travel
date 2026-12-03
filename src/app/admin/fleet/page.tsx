import React from "react";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { isCloudinaryConfigured } from "@/lib/cloudinary";
import { repository } from "@/lib/repository";
import { AdminFleetClient } from "@/components/admin/AdminFleetClient";

export const dynamic = "force-dynamic";

export default async function AdminFleetPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const [vehicles, categories, services] = await Promise.all([
    repository.getVehicles(),
    repository.getCategories(),
    repository.getServices(false),
  ]);

  return (
    <AdminFleetClient
      initialVehicles={vehicles}
      categories={categories}
      services={services}
      cloudinaryConfigured={isCloudinaryConfigured()}
    />
  );
}
