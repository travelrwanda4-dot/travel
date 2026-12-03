import React from "react";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { repository } from "@/lib/repository";
import { AdminInvoicesClient } from "@/components/admin/AdminInvoicesClient";

export const dynamic = "force-dynamic";

export default async function AdminInvoicesPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const [invoices, vehicles, services, enquiries] = await Promise.all([
    repository.getInvoices(),
    repository.getVehicles(),
    repository.getServices(false),
    repository.getEnquiries(),
  ]);

  return (
    <div className="space-y-6">
      <AdminInvoicesClient
        initialInvoices={invoices}
        vehicles={vehicles}
        services={services}
        enquiries={enquiries}
        adminEmail={session.email}
      />
    </div>
  );
}
