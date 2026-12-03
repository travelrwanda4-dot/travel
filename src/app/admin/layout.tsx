import React from "react";
import { getAdminSession } from "@/lib/auth";
import { getActiveDataBackend, repository } from "@/lib/repository";
import { AdminLayoutShell } from "@/components/admin/AdminLayoutShell";
import { AdminSidebar, type AdminSidebarCounts } from "@/components/admin/AdminSidebar";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getAdminSession();
  let counts: AdminSidebarCounts = {
    newBookings: 0,
    pendingInvoices: 0,
    publishedVehicles: 0,
  };

  if (session) {
    try {
      const [enquiries, invoices, vehicles] = await Promise.all([
        repository.getEnquiries(),
        repository.getInvoices(),
        repository.getVehicles(),
      ]);

      counts = {
        newBookings: enquiries.filter((e) => e.status === "New").length,
        pendingInvoices: invoices.filter(
          (i) =>
            i.status === "Issued" ||
            i.status === "Overdue" ||
            i.status === "Partially Paid"
        ).length,
        publishedVehicles: vehicles.filter((v) => v.isPublished).length,
      };
    } catch (error) {
      console.error("[AdminLayout] Failed fetching sidebar badge counts:", error);
    }
  }

  const activeBackend = getActiveDataBackend();

  return (
    <AdminLayoutShell
      sidebar={
        session ? (
          <AdminSidebar
            userEmail={session.email}
            counts={counts}
            activeBackend={activeBackend}
          />
        ) : null
      }
    >
      {children}
    </AdminLayoutShell>
  );
}
