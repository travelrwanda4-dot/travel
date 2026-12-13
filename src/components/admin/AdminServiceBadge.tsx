import React from "react";
import {
  Briefcase,
  Building2,
  Car,
  Plane,
  Sparkles,
  UserCheck,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface AdminServiceMeta {
  Icon: LucideIcon;
  badgeClass: string;
  iconBoxClass: string;
  iconColorClass: string;
  isApartment: boolean;
  isVettedDriver: boolean;
}

export function getAdminServiceMeta(serviceType?: string | null): AdminServiceMeta {
  switch (serviceType) {
    case "chauffeur-service":
      return {
        Icon: UserCheck,
        badgeClass:
          "bg-emerald-50 text-emerald-800 border-emerald-200/90",
        iconBoxClass:
          "bg-emerald-50 border-emerald-200/90 text-emerald-700",
        iconColorClass: "text-emerald-600",
        isApartment: false,
        isVettedDriver: true,
      };
    case "apartments":
      return {
        Icon: Building2,
        badgeClass: "bg-amber-50 text-amber-900 border-amber-200/90",
        iconBoxClass: "bg-amber-50 border-amber-200/90 text-amber-700",
        iconColorClass: "text-amber-600",
        isApartment: true,
        isVettedDriver: false,
      };
    case "airport-transfer":
      return {
        Icon: Plane,
        badgeClass: "bg-sky-50 text-sky-800 border-sky-200/90",
        iconBoxClass: "bg-sky-50 border-sky-200/90 text-sky-700",
        iconColorClass: "text-sky-600",
        isApartment: false,
        isVettedDriver: false,
      };
    case "wedding-event":
      return {
        Icon: Sparkles,
        badgeClass: "bg-violet-50 text-violet-800 border-violet-200/90",
        iconBoxClass: "bg-violet-50 border-violet-200/90 text-violet-700",
        iconColorClass: "text-violet-600",
        isApartment: false,
        isVettedDriver: false,
      };
    case "group-transport":
      return {
        Icon: Users,
        badgeClass: "bg-teal-50 text-teal-800 border-teal-200/90",
        iconBoxClass: "bg-teal-50 border-teal-200/90 text-teal-700",
        iconColorClass: "text-teal-600",
        isApartment: false,
        isVettedDriver: false,
      };
    case "corporate-transport":
      return {
        Icon: Briefcase,
        badgeClass: "bg-indigo-50 text-indigo-800 border-indigo-200/90",
        iconBoxClass: "bg-indigo-50 border-indigo-200/90 text-indigo-700",
        iconColorClass: "text-indigo-600",
        isApartment: false,
        isVettedDriver: false,
      };
    case "car-rental":
    default:
      return {
        Icon: Car,
        badgeClass:
          "bg-[#0F284E]/8 text-[#0F284E] border-[#0F284E]/15",
        iconBoxClass:
          "bg-slate-50 border-slate-200/90 text-[#0F284E]",
        iconColorClass: "text-[#0F284E]",
        isApartment: false,
        isVettedDriver: false,
      };
  }
}

export function formatOfficialServiceLabel(serviceType?: string | null): string {
  switch (serviceType) {
    case "chauffeur-service":
      return "Vetted Drivers & Chauffeur Service";
    case "apartments":
      return "Furnished Apartments & Stays";
    case "car-rental":
      return "Car Rental";
    case "airport-transfer":
      return "Airport Transfers (KGL)";
    case "wedding-event":
      return "Weddings & Ceremonies";
    case "group-transport":
      return "Vans & Group Transport";
    case "corporate-transport":
      return "Corporate & Event Transport";
    default:
      return (serviceType || "Car Rental")
        .replace(/-/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
  }
}

interface AdminServiceBadgeProps {
  serviceType?: string | null;
  label: string;
  size?: "xs" | "sm";
  className?: string;
}

export function AdminServiceBadge({
  serviceType,
  label,
  size = "sm",
  className = "",
}: AdminServiceBadgeProps) {
  const { Icon, badgeClass } = getAdminServiceMeta(serviceType);
  const sizeClass =
    size === "xs"
      ? "px-2 py-0.5 text-[10px] gap-1"
      : "px-2.5 py-1 text-[11px] gap-1.5";
  const iconSizeClass = size === "xs" ? "h-2.5 w-2.5" : "h-3 w-3";

  return (
    <span
      className={`inline-flex items-center rounded-full border font-bold whitespace-nowrap ${badgeClass} ${sizeClass} ${className}`}
    >
      <Icon className={`${iconSizeClass} shrink-0`} />
      <span>{label}</span>
    </span>
  );
}
