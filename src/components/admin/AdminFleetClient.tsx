"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ASSET_SLOTS, getVehicleAssetSlot } from "@/lib/assets";
import {
  formatBytesCompact,
  optimizeVehicleImageFile,
} from "@/lib/client-image-optimizer";
import {
  localizeCategory,
  localizeService,
  localizeVehicle,
} from "@/lib/i18n/catalog";
import type { Category, ServiceItem, Vehicle } from "@/lib/seed-data";
import { useI18n } from "@/components/i18n/LocaleProvider";
import {
  AdminModal,
  AdminToast,
  ConfirmDialog,
  SafeVehicleImage,
  useAdminToast,
  useSyncedState,
} from "./AdminUi";
import {
  AlertCircle,
  Camera,
  Car,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";

interface AdminFleetClientProps {
  initialVehicles: Vehicle[];
  categories: Category[];
  services: ServiceItem[];
  cloudinaryConfigured: boolean;
}

interface VehicleFormState {
  id: string | null;
  name: string;
  subtitle: string;
  description: string;
  categoryIds: string[];
  confirmedServices: string[];
  passengerCapacity: string;
  luggageCapacity: string;
  transmission: string;
  fuelType: string;
  dailyRateRwf: string;
  suitableUsesText: string;
  includedItemsText: string;
  excludedItemsText: string;
  imageUrl: string;
  cloudinaryPublicId: string;
  isPublished: boolean;
  isFeatured: boolean;
}

const BUILTIN_FLEET_PRESETS = Object.values(ASSET_SLOTS).filter(
  (slot) =>
    slot.category === "fleet" &&
    !slot.id.includes("v8-main") &&
    !slot.id.includes("starex-main") &&
    !slot.id.includes("wedding-bridal")
);

function createEmptyForm(): VehicleFormState {
  return {
    id: null,
    name: "",
    subtitle: "",
    description: "",
    categoryIds: ["cat-suv"],
    confirmedServices: ["car-rental", "airport-transfer", "chauffeur-service"],
    passengerCapacity: "5",
    luggageCapacity: "3",
    transmission: "Automatic",
    fuelType: "Petrol",
    dailyRateRwf: "",
    suitableUsesText: "Executive city transport, Kigali Airport pickup",
    includedItemsText:
      "Pre-dispatch inspection, 24/7 dispatch coordinator support",
    excludedItemsText: "Fuel",
    imageUrl: "",
    cloudinaryPublicId: "",
    isPublished: true,
    isFeatured: false,
  };
}

function vehicleToFormState(v: Vehicle): VehicleFormState {
  const resolvedSlot = getVehicleAssetSlot(v);
  return {
    id: v.id,
    name: v.name,
    subtitle: v.subtitle || "",
    description: v.description || "",
    categoryIds: [...(v.categoryIds || [])],
    confirmedServices: [...(v.confirmedServices || [])],
    passengerCapacity:
      v.passengerCapacity !== null && v.passengerCapacity !== undefined
        ? String(v.passengerCapacity)
        : "",
    luggageCapacity:
      v.luggageCapacity !== null && v.luggageCapacity !== undefined
        ? String(v.luggageCapacity)
        : "",
    transmission: v.transmission || "",
    fuelType: v.fuelType || "",
    dailyRateRwf:
      v.dailyRateRwf !== null && v.dailyRateRwf !== undefined
        ? String(v.dailyRateRwf)
        : "",
    suitableUsesText: (v.suitableUses || []).join(", "),
    includedItemsText: (v.includedItems || []).join(", "),
    excludedItemsText: (v.excludedItems || []).join(", "),
    imageUrl: v.imageUrl || resolvedSlot.publicPath || "",
    cloudinaryPublicId: v.cloudinaryPublicId || "",
    isPublished: v.isPublished,
    isFeatured: v.isFeatured,
  };
}

function splitListInput(text: string): string[] {
  return text
    .split(/[\n,]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function AdminFleetClient({
  initialVehicles,
  categories,
  services,
  cloudinaryConfigured,
}: AdminFleetClientProps) {
  const router = useRouter();
  const { locale, dict } = useI18n();
  const fr = locale === "fr";
  const { toast, showToast, dismissToast } = useAdminToast();

  const [vehicles, setVehicles] = useSyncedState<Vehicle[]>(initialVehicles);
  const [searchQuery, setSearchQuery] = useState("");
  const [publishFilter, setPublishFilter] = useState<
    "all" | "published" | "draft" | "featured"
  >("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState<VehicleFormState>(createEmptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Busy & Delete confirm state
  const [busyVehicleId, setBusyVehicleId] = useState<string | null>(null);
  const [vehicleToDelete, setVehicleToDelete] = useState<Vehicle | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const stats = useMemo(() => {
    const total = vehicles.length;
    const published = vehicles.filter((v) => v.isPublished).length;
    const drafts = total - published;
    const featured = vehicles.filter((v) => v.isFeatured).length;
    return { total, published, drafts, featured };
  }, [vehicles]);

  const filteredVehicles = useMemo(() => {
    return vehicles.filter((v) => {
      if (publishFilter === "published" && !v.isPublished) return false;
      if (publishFilter === "draft" && v.isPublished) return false;
      if (publishFilter === "featured" && !v.isFeatured) return false;

      if (
        categoryFilter !== "all" &&
        !(v.categoryIds || []).includes(categoryFilter)
      ) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const lv = localizeVehicle(v, locale);
        return (
          v.name.toLowerCase().includes(q) ||
          lv.name.toLowerCase().includes(q) ||
          v.slug.toLowerCase().includes(q) ||
          v.subtitle.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [vehicles, publishFilter, categoryFilter, searchQuery, locale]);

  const openAddModal = () => {
    setForm(createEmptyForm());
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (v: Vehicle) => {
    setForm(vehicleToFormState(v));
    setFormError(null);
    setIsModalOpen(true);
  };

  const uploadImageFile = async (file: File) => {
    setFormError(null);

    if (file.size > 25 * 1024 * 1024) {
      setFormError(
        fr
          ? "L’image est trop volumineuse (max 25 Mo)."
          : "Image file is too large. Maximum raw size is 25 MB."
      );
      return;
    }

    setIsUploadingImage(true);

    try {
      const optimized = await optimizeVehicleImageFile(file);

      if (optimized.finalBytes > 10 * 1024 * 1024) {
        throw new Error(
          fr
            ? "Même après compression, l’image dépasse 10 Mo."
            : "Image still exceeds 10 MB after compression. Please choose a smaller photo."
        );
      }

      const body = new FormData();
      body.append("file", optimized.file);

      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body,
      });

      if (res.status === 413) {
        throw new Error(
          fr
            ? "Fichier trop lourd pour l’hébergeur (max ~4,5 Mo). Veuillez compresser la photo et réessayer."
            : "Photo exceeds the server upload limit (~4.5 MB). Please choose a smaller image and try again."
        );
      }

      const data = (await res.json().catch(() => ({}))) as {
        url?: string;
        publicId?: string;
        error?: string;
      };

      if (!res.ok || !data.url) {
        throw new Error(
          data.error ||
            (fr
              ? "Échec de l’envoi vers Cloudinary."
              : "Failed to upload image to Cloudinary.")
        );
      }

      setForm((prev) => ({
        ...prev,
        imageUrl: data.url!,
        cloudinaryPublicId: data.publicId || "",
      }));
      showToast(
        optimized.wasCompressed
          ? fr
            ? `Photo optimisée (${formatBytesCompact(optimized.originalBytes)} → ${formatBytesCompact(optimized.finalBytes)}) et téléversée.`
            : `Photo optimized (${formatBytesCompact(optimized.originalBytes)} → ${formatBytesCompact(optimized.finalBytes)}) and uploaded.`
          : fr
            ? "Photo téléversée avec succès."
            : "Photo uploaded successfully."
      );
    } catch (err: unknown) {
      setFormError(
        err instanceof Error
          ? err.message
          : fr
            ? "Échec du téléversement."
            : "Image upload failed."
      );
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleImageFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    await uploadImageFile(file);
  };

  const toggleArrayValue = (
    field: "categoryIds" | "confirmedServices",
    value: string
  ) => {
    setForm((prev) => {
      const exists = prev[field].includes(value);
      return {
        ...prev,
        [field]: exists
          ? prev[field].filter((item) => item !== value)
          : [...prev[field], value],
      };
    });
  };

  const handleSaveVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!form.name.trim()) {
      setFormError(
        fr ? "Le nom du véhicule est obligatoire." : "Vehicle name is required."
      );
      return;
    }

    if (!form.imageUrl.trim()) {
      setFormError(
        fr
          ? "Veuillez téléverser une photo ou sélectionner une image."
          : "Please upload a vehicle photo or pick/enter an image URL."
      );
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        subtitle: form.subtitle.trim(),
        description: form.description.trim(),
        categoryIds: form.categoryIds,
        confirmedServices: form.confirmedServices,
        passengerCapacity: form.passengerCapacity.trim()
          ? Number(form.passengerCapacity)
          : null,
        luggageCapacity: form.luggageCapacity.trim()
          ? Number(form.luggageCapacity)
          : null,
        transmission: form.transmission.trim() || null,
        fuelType: form.fuelType.trim() || null,
        dailyRateRwf: form.dailyRateRwf.trim()
          ? Number(form.dailyRateRwf)
          : null,
        suitableUses: splitListInput(form.suitableUsesText),
        includedItems: splitListInput(form.includedItemsText),
        excludedItems: splitListInput(form.excludedItemsText),
        imageUrl: form.imageUrl.trim(),
        cloudinaryPublicId: form.cloudinaryPublicId.trim() || null,
        primaryAssetSlot: form.imageUrl.trim(),
        isPublished: form.isPublished,
        isFeatured: form.isFeatured,
      };

      const isEditing = Boolean(form.id);
      const endpoint = isEditing
        ? `/api/admin/vehicles/${form.id}`
        : "/api/admin/vehicles";
      const method = isEditing ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json().catch(() => ({}))) as {
        vehicle?: Vehicle;
        error?: string;
      };

      if (!res.ok || !data.vehicle) {
        throw new Error(
          data.error ||
            (fr
              ? "Impossible d’enregistrer le véhicule."
              : "Failed to save vehicle.")
        );
      }

      if (isEditing) {
        setVehicles((prev) =>
          prev.map((v) => (v.id === data.vehicle!.id ? data.vehicle! : v))
        );
        showToast(
          fr
            ? `Véhicule « ${data.vehicle.name} » mis à jour`
            : `Updated "${data.vehicle.name}"`
        );
      } else {
        setVehicles((prev) => [data.vehicle!, ...prev]);
        showToast(
          fr
            ? `« ${data.vehicle.name} » ajouté à la flotte`
            : `Added "${data.vehicle.name}" to fleet`
        );
      }

      setIsModalOpen(false);
      router.refresh();
    } catch (err: unknown) {
      setFormError(
        err instanceof Error
          ? err.message
          : fr
            ? "Impossible d’enregistrer le véhicule."
            : "Failed to save vehicle."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handlePatchVehicleFlags = async (
    vehicle: Vehicle,
    patch: { isPublished?: boolean; isFeatured?: boolean },
    successMessage: string
  ) => {
    setBusyVehicleId(vehicle.id);
    try {
      const res = await fetch(`/api/admin/vehicles/${vehicle.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = (await res.json().catch(() => ({}))) as {
        vehicle?: Vehicle;
        error?: string;
      };
      if (!res.ok || !data.vehicle) {
        throw new Error(data.error || "Failed to update vehicle.");
      }
      setVehicles((prev) =>
        prev.map((v) => (v.id === vehicle.id ? data.vehicle! : v))
      );
      showToast(successMessage);
      router.refresh();
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Failed to update vehicle.",
        "error"
      );
    } finally {
      setBusyVehicleId(null);
    }
  };

  const confirmDeleteVehicle = async () => {
    if (!vehicleToDelete) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/vehicles/${vehicleToDelete.id}`, {
        method: "DELETE",
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Failed to delete vehicle.");
      }
      const deletedName = vehicleToDelete.name;
      setVehicles((prev) => prev.filter((v) => v.id !== vehicleToDelete.id));
      setVehicleToDelete(null);
      showToast(
        fr ? `Supprimé : « ${deletedName} »` : `Deleted "${deletedName}"`,
        "info"
      );
      router.refresh();
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Failed to delete vehicle.",
        "error"
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <AdminToast toast={toast} onDismiss={dismissToast} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#0F284E]/60">
              {dict.admin.fleetPage.eyebrow}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
                cloudinaryConfigured
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-amber-50 text-amber-800 border-amber-200"
              }`}
            >
              <Camera className="h-3 w-3" />
              <span>
                {cloudinaryConfigured
                  ? fr
                    ? "Cloudinary connecté"
                    : "Cloudinary Connected"
                  : fr
                    ? "Cloudinary non configuré"
                    : "Cloudinary Pending"}
              </span>
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F284E] tracking-tight">
            {dict.admin.fleetPage.title}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            {dict.admin.fleetPage.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F284E] hover:bg-[#1A3E72] px-5 py-2.5 text-xs font-bold text-white shadow-sm shadow-[#0F284E]/20 transition-all cursor-pointer shrink-0"
        >
          <Plus className="h-4 w-4 text-[#FACC15]" />
          <span>{fr ? "Ajouter un véhicule" : "Add New Vehicle"}</span>
        </button>
      </div>

      {/* Fleet KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <button
          type="button"
          onClick={() => {
            setPublishFilter("all");
            setCategoryFilter("all");
          }}
          className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
            publishFilter === "all" && categoryFilter === "all"
              ? "border-[#0F284E] bg-white ring-2 ring-[#0F284E]/15 shadow-sm"
              : "border-slate-200 bg-white hover:border-slate-300 shadow-2xs"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {fr ? "Flotte totale" : "Total Fleet"}
            </span>
            <Car className="h-4 w-4 text-[#0F284E]" />
          </div>
          <div className="mt-1.5 font-display text-2xl sm:text-3xl font-black text-[#0F284E]">
            {stats.total}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setPublishFilter("published")}
          className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
            publishFilter === "published"
              ? "border-emerald-500 bg-emerald-50/70 ring-2 ring-emerald-400/25 shadow-sm"
              : "border-slate-200 bg-white hover:border-emerald-300 shadow-2xs"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
              {fr ? "Publiés en ligne" : "Published Live"}
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-1.5 font-display text-2xl sm:text-3xl font-black text-emerald-800">
            {stats.published}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setPublishFilter("featured")}
          className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
            publishFilter === "featured"
              ? "border-amber-500 bg-amber-50/70 ring-2 ring-amber-400/25 shadow-sm"
              : "border-slate-200 bg-white hover:border-amber-300 shadow-2xs"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
              {fr ? "En vedette" : "Featured"}
            </span>
            <Star className="h-4 w-4 text-amber-500 fill-amber-400" />
          </div>
          <div className="mt-1.5 font-display text-2xl sm:text-3xl font-black text-amber-900">
            {stats.featured}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setPublishFilter("draft")}
          className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
            publishFilter === "draft"
              ? "border-slate-600 bg-slate-100 ring-2 ring-slate-400/25 shadow-sm"
              : "border-slate-200 bg-white hover:border-slate-300 shadow-2xs"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {fr ? "Brouillons" : "Drafts"}
            </span>
            <EyeOff className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-1.5 font-display text-2xl sm:text-3xl font-black text-slate-700">
            {stats.drafts}
          </div>
        </button>
      </div>

      {/* Search & Category Filter Toolbar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                fr
                  ? "Rechercher par nom, modèle ou slug..."
                  : "Search vehicles by name, model, or slug..."
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-8 py-2 text-xs text-slate-900 focus:bg-white focus:border-[#0F284E] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {(
              [
                { id: "all", label: fr ? "Tous" : "All", count: stats.total },
                {
                  id: "published",
                  label: fr ? "Publiés" : "Published",
                  count: stats.published,
                },
                {
                  id: "featured",
                  label: fr ? "Vedette" : "Featured",
                  count: stats.featured,
                },
                {
                  id: "draft",
                  label: fr ? "Brouillons" : "Drafts",
                  count: stats.drafts,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPublishFilter(tab.id)}
                className={`rounded-full px-3 py-1.5 font-semibold transition-colors cursor-pointer border ${
                  publishFilter === tab.id
                    ? "bg-[#0F284E] text-white border-[#0F284E]"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {tab.label}{" "}
                <span className="font-mono text-[10px] opacity-80">
                  ({tab.count})
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-2.5 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setCategoryFilter("all")}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
              categoryFilter === "all"
                ? "bg-[#0F284E]/10 text-[#0F284E] font-bold"
                : "text-slate-500 hover:bg-slate-100"
            }`}
          >
            {fr ? "Toutes les catégories" : "All Categories"}
          </button>
          {categories.map((cat) => {
            const loc = localizeCategory(cat, locale);
            const active = categoryFilter === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(active ? "all" : cat.id)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? "bg-[#0F284E]/10 text-[#0F284E] font-bold"
                    : "text-slate-500 hover:bg-slate-100"
                }`}
              >
                {loc.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Vehicle Grid */}
      {filteredVehicles.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <Car className="h-6 w-6" />
          </div>
          <p className="text-sm font-bold text-[#0F284E]">
            {fr
              ? "Aucun véhicule ne correspond à ce filtre."
              : "No vehicles match your current filter."}
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F284E] hover:bg-[#1A3E72] px-4 py-2 text-xs font-bold text-white cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 text-[#FACC15]" />
            <span>{fr ? "Ajouter un véhicule" : "Add New Vehicle"}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredVehicles.map((rawVehicle) => {
            const v = localizeVehicle(rawVehicle, locale);
            const slot = getVehicleAssetSlot(rawVehicle);
            const isBusy = busyVehicleId === rawVehicle.id;

            return (
              <div
                key={rawVehicle.id}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white shadow-2xs hover:shadow-md hover:border-[#0F284E]/30 transition-all overflow-hidden"
              >
                <div>
                  {/* Image */}
                  <div className="relative aspect-[3/2] w-full overflow-hidden bg-slate-100 border-b border-slate-100">
                    <SafeVehicleImage
                      src={slot.publicPath}
                      alt={v.name}
                      presentation={slot.imagePresentation}
                      className={`object-cover ${slot.imagePosition || "object-center"} transition-transform duration-300 group-hover:scale-[1.02]`}
                    />

                    {/* Top badges overlay */}
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold shadow-sm backdrop-blur-xs border ${
                          rawVehicle.isPublished
                            ? "bg-emerald-600/95 text-white border-emerald-500"
                            : "bg-slate-800/85 text-white border-slate-700"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            rawVehicle.isPublished
                              ? "bg-[#FACC15]"
                              : "bg-slate-400"
                          }`}
                        />
                        {rawVehicle.isPublished
                          ? dict.admin.fleetPage.publishedLive
                          : dict.admin.fleetPage.draftLead}
                      </span>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handlePatchVehicleFlags(
                            rawVehicle,
                            { isFeatured: !rawVehicle.isFeatured },
                            rawVehicle.isFeatured
                              ? fr
                                ? `Retiré des vedettes : ${rawVehicle.name}`
                                : `Removed "${rawVehicle.name}" from Featured`
                              : fr
                                ? `Mis en vedette : ${rawVehicle.name}`
                                : `Marked "${rawVehicle.name}" as Featured`
                          )
                        }
                        title={
                          rawVehicle.isFeatured
                            ? fr
                              ? "Retirer des vedettes"
                              : "Remove from Featured"
                            : fr
                              ? "Mettre en vedette"
                              : "Mark as Featured"
                        }
                        className={`flex h-8 w-8 items-center justify-center rounded-full shadow-sm backdrop-blur-xs transition-all cursor-pointer disabled:opacity-50 ${
                          rawVehicle.isFeatured
                            ? "bg-[#FACC15] text-[#091A34]"
                            : "bg-white/85 text-slate-500 hover:bg-white hover:text-amber-500"
                        }`}
                      >
                        <Star
                          className={`h-4 w-4 ${
                            rawVehicle.isFeatured ? "fill-[#091A34]" : ""
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-4 space-y-3">
                    <div>
                      <span className="text-[10px] uppercase font-mono text-slate-400 truncate block">
                        /{v.slug}
                      </span>
                      <h3 className="font-display text-base font-extrabold text-[#0F284E] mt-0.5 leading-snug">
                        {v.name}
                      </h3>
                      <p className="text-xs text-slate-500 line-clamp-2 mt-1">
                        {v.subtitle}
                      </p>
                    </div>

                    {/* Specs Pills */}
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-[11px]">
                      <div className="rounded-xl bg-slate-50 px-2.5 py-2 border border-slate-100">
                        <span className="text-[10px] text-slate-400 block">
                          {fr ? "Places" : "Seats"}
                        </span>
                        <strong className="text-[#0F284E] font-bold flex items-center gap-1 mt-0.5">
                          <Users className="h-3 w-3 text-slate-400" />
                          {v.passengerCapacity !== null
                            ? v.passengerCapacity
                            : "—"}
                        </strong>
                      </div>
                      <div className="rounded-xl bg-slate-50 px-2.5 py-2 border border-slate-100">
                        <span className="text-[10px] text-slate-400 block">
                          {fr ? "Boîte" : "Gearbox"}
                        </span>
                        <strong className="text-[#0F284E] font-bold block truncate mt-0.5">
                          {v.transmission
                            ? v.transmission.split(" ")[0]
                            : "—"}
                        </strong>
                      </div>
                      <div className="rounded-xl bg-slate-50 px-2.5 py-2 border border-slate-100">
                        <span className="text-[10px] text-slate-400 block">
                          {fr ? "Tarif / j" : "Daily Rate"}
                        </span>
                        <strong className="text-[#0F284E] font-mono font-bold block truncate mt-0.5">
                          {v.dailyRateRwf
                            ? `${v.dailyRateRwf.toLocaleString()}`
                            : fr
                              ? "Sur devis"
                              : "Quote"}
                        </strong>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="px-4 py-3 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() =>
                      handlePatchVehicleFlags(
                        rawVehicle,
                        { isPublished: !rawVehicle.isPublished },
                        !rawVehicle.isPublished
                          ? fr
                            ? `Publié : « ${rawVehicle.name} »`
                            : `Published "${rawVehicle.name}"`
                          : fr
                            ? `Mis en brouillon : « ${rawVehicle.name} »`
                            : `Moved "${rawVehicle.name}" to Draft`
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 cursor-pointer disabled:opacity-50"
                  >
                    {isBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : rawVehicle.isPublished ? (
                      <EyeOff className="h-3.5 w-3.5 text-slate-500" />
                    ) : (
                      <Eye className="h-3.5 w-3.5 text-emerald-600" />
                    )}
                    <span>
                      {rawVehicle.isPublished
                        ? fr
                          ? "Masquer"
                          : "Unpublish"
                        : fr
                          ? "Publier"
                          : "Publish"}
                    </span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => openEditModal(rawVehicle)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0F284E] hover:bg-[#1A3E72] px-3 py-1.5 text-[11px] font-semibold text-white transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Edit3 className="h-3.5 w-3.5 text-[#FACC15]" />
                      <span>{fr ? "Modifier" : "Edit"}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setVehicleToDelete(rawVehicle)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-600 transition-colors cursor-pointer disabled:opacity-50"
                      title={fr ? "Supprimer" : "Delete Vehicle"}
                      aria-label={fr ? "Supprimer" : "Delete Vehicle"}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ADD / EDIT VEHICLE MODAL */}
      <AdminModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        eyebrow={dict.admin.fleetPage.eyebrow}
        title={
          form.id
            ? fr
              ? "Modifier le véhicule"
              : "Edit Vehicle Details"
            : fr
              ? "Ajouter un véhicule à la flotte"
              : "Add New Vehicle to Fleet"
        }
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSaveVehicle} className="p-6 space-y-5 text-xs">
          {formError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
              <span>{formError}</span>
            </div>
          )}

          {/* Photo Upload + Drag-and-Drop + Presets */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingFile(true);
            }}
            onDragLeave={() => setIsDraggingFile(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDraggingFile(false);
              const file = e.dataTransfer.files?.[0];
              if (file) uploadImageFile(file);
            }}
            className={`space-y-3 rounded-2xl border-2 border-dashed p-4 transition-colors ${
              isDraggingFile
                ? "border-[#0F284E] bg-[#0F284E]/5"
                : "border-slate-200 bg-slate-50"
            }`}
          >
            <div className="flex items-center justify-between">
              <label className="font-bold text-[#0F284E] uppercase tracking-wider text-[11px]">
                {fr ? "Photo du véhicule *" : "Vehicle Photo *"}
              </label>
              <span className="text-[10px] text-slate-400">
                {fr
                  ? "JPG, PNG, WebP, AVIF (optimisation auto)"
                  : "JPG, PNG, WebP, AVIF (auto-compressed)"}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
              <div className="relative h-28 w-44 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
                <SafeVehicleImage
                  src={form.imageUrl}
                  alt={form.name || "Vehicle preview"}
                  sizes="176px"
                />
              </div>

              <div className="flex-1 space-y-2.5 w-full">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-2 rounded-xl bg-[#0F284E] hover:bg-[#1A3E72] px-4 py-2 text-xs font-bold text-white cursor-pointer transition-colors">
                    {isUploadingImage ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin text-[#FACC15]" />
                        <span>
                          {fr ? "Téléversement..." : "Uploading..."}
                        </span>
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4 text-[#FACC15]" />
                        <span>
                          {fr ? "Téléverser une photo" : "Upload Photo"}
                        </span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      disabled={isUploadingImage}
                      onChange={handleImageFileChange}
                      className="hidden"
                    />
                  </label>
                  <span className="text-[11px] text-slate-500">
                    {fr
                      ? "ou glissez-déposez ici"
                      : "or drag & drop here"}
                  </span>
                </div>

                <input
                  type="text"
                  value={form.imageUrl}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      imageUrl: e.target.value,
                      cloudinaryPublicId: "",
                    }))
                  }
                  placeholder="https://res.cloudinary.com/... or /images/fleet/..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-mono text-slate-700 focus:border-[#0F284E] focus:outline-none"
                />
              </div>
            </div>

            {/* Quick pick from built-in verified fleet photos */}
            <div className="pt-2 border-t border-slate-200/70">
              <span className="text-[10px] font-semibold text-slate-500 block mb-1.5">
                {fr
                  ? "Ou choisir dans la galerie flotte :"
                  : "Or quick-pick from fleet gallery:"}
              </span>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {BUILTIN_FLEET_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        imageUrl: preset.publicPath,
                        cloudinaryPublicId: "",
                      }))
                    }
                    className={`shrink-0 rounded-lg border px-2.5 py-1 text-[10px] font-semibold transition-colors cursor-pointer ${
                      form.imageUrl === preset.publicPath
                        ? "border-[#0F284E] bg-[#0F284E] text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:border-[#0F284E]"
                    }`}
                  >
                    {preset.title}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Basic Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2 space-y-1">
              <label className="font-bold text-slate-700 block">
                {fr ? "Nom du véhicule *" : "Vehicle Name *"}
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Toyota Land Cruiser Prado TXL"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs focus:bg-white focus:border-[#0F284E] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 space-y-1">
              <label className="font-bold text-slate-700 block">
                {fr ? "Sous-titre court" : "Short Subtitle"}
              </label>
              <input
                type="text"
                value={form.subtitle}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                placeholder="e.g. Executive 4x4 SUV for Kigali VIP & upcountry routes"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs focus:bg-white focus:border-[#0F284E] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 space-y-1">
              <label className="font-bold text-slate-700 block">
                {fr ? "Description complète" : "Full Description"}
              </label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder="Describe comfort, interior features, and ideal routes..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs focus:bg-white focus:border-[#0F284E] focus:outline-none"
              />
            </div>
          </div>

          {/* Technical Specs */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="font-bold text-slate-700 block">
                {fr ? "Places" : "Seats"}
              </label>
              <input
                type="number"
                min="1"
                max="100"
                value={form.passengerCapacity}
                onChange={(e) =>
                  setForm({ ...form, passengerCapacity: e.target.value })
                }
                placeholder="7"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono focus:bg-white focus:border-[#0F284E] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-700 block">
                {fr ? "Bagages" : "Luggage (Bags)"}
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={form.luggageCapacity}
                onChange={(e) =>
                  setForm({ ...form, luggageCapacity: e.target.value })
                }
                placeholder="4"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono focus:bg-white focus:border-[#0F284E] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-700 block">
                {fr ? "Tarif / jour (RWF)" : "Daily Rate (RWF)"}
              </label>
              <input
                type="number"
                min="0"
                value={form.dailyRateRwf}
                onChange={(e) =>
                  setForm({ ...form, dailyRateRwf: e.target.value })
                }
                placeholder={fr ? "Vide = Sur devis" : "Blank = Request Quote"}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono focus:bg-white focus:border-[#0F284E] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-700 block">
                {fr ? "Transmission" : "Transmission"}
              </label>
              <input
                type="text"
                value={form.transmission}
                onChange={(e) =>
                  setForm({ ...form, transmission: e.target.value })
                }
                placeholder="Automatic / Manual"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:bg-white focus:border-[#0F284E] focus:outline-none"
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label className="font-bold text-slate-700 block">
                {fr ? "Carburant / Motorisation" : "Fuel Type"}
              </label>
              <input
                type="text"
                value={form.fuelType}
                onChange={(e) => setForm({ ...form, fuelType: e.target.value })}
                placeholder="Diesel / Petrol / Hybrid / Electric"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:bg-white focus:border-[#0F284E] focus:outline-none"
              />
            </div>
          </div>

          {/* Categories */}
          <div className="space-y-2">
            <label className="font-bold text-slate-700 block">
              {fr ? "Catégories de flotte" : "Fleet Categories"}
            </label>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => {
                const checked = form.categoryIds.includes(cat.id);
                const localizedCat = localizeCategory(cat, locale);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleArrayValue("categoryIds", cat.id)}
                    className={`rounded-full px-3 py-1.5 text-[11px] font-semibold border transition-colors cursor-pointer ${
                      checked
                        ? "bg-[#0F284E] text-white border-[#0F284E]"
                        : "bg-white text-slate-600 border-slate-200 hover:border-[#0F284E]"
                    }`}
                  >
                    {localizedCat.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Supported Services */}
          <div className="space-y-2">
            <label className="font-bold text-slate-700 block">
              {fr ? "Services compatibles" : "Supported Services"}
            </label>
            <div className="flex flex-wrap gap-2">
              {services
                .filter((s) => !s.requiresOwnerConfirmation && s.slug !== "apartments")
                .map((srv) => {
                  const checked = form.confirmedServices.includes(srv.slug);
                  const localizedSrv = localizeService(srv, locale);
                  return (
                    <button
                      key={srv.id}
                      type="button"
                      onClick={() =>
                        toggleArrayValue("confirmedServices", srv.slug)
                      }
                      className={`rounded-full px-3 py-1.5 text-[11px] font-semibold border transition-colors cursor-pointer ${
                        checked
                          ? "bg-emerald-700 text-white border-emerald-700"
                          : "bg-white text-slate-600 border-slate-200 hover:border-emerald-600"
                      }`}
                    >
                      {localizedSrv.name}
                    </button>
                  );
                })}
            </div>
          </div>

          {/* Comma-separated lists */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="font-bold text-slate-700 block">
                {fr ? "Usages recommandés" : "Suitable Uses"}
              </label>
              <textarea
                rows={2}
                value={form.suitableUsesText}
                onChange={(e) =>
                  setForm({ ...form, suitableUsesText: e.target.value })
                }
                placeholder="Comma separated"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs focus:bg-white focus:border-[#0F284E] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-700 block">
                {fr ? "Inclus" : "Included Items"}
              </label>
              <textarea
                rows={2}
                value={form.includedItemsText}
                onChange={(e) =>
                  setForm({ ...form, includedItemsText: e.target.value })
                }
                placeholder="Comma separated"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs focus:bg-white focus:border-[#0F284E] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-700 block">
                {fr ? "Non inclus" : "Excluded Items"}
              </label>
              <textarea
                rows={2}
                value={form.excludedItemsText}
                onChange={(e) =>
                  setForm({ ...form, excludedItemsText: e.target.value })
                }
                placeholder="Comma separated"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs focus:bg-white focus:border-[#0F284E] focus:outline-none"
              />
            </div>
          </div>

          {/* Visibility Toggles */}
          <div className="flex flex-wrap items-center gap-6 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <label className="flex items-center gap-2 cursor-pointer font-semibold text-[#0F284E]">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) =>
                  setForm({ ...form, isPublished: e.target.checked })
                }
                className="h-4 w-4 rounded accent-[#0F284E]"
              />
              <span>
                {fr
                  ? "Publier sur le site public"
                  : "Publish Live on Public Fleet"}
              </span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer font-semibold text-[#0F284E]">
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(e) =>
                  setForm({ ...form, isFeatured: e.target.checked })
                }
                className="h-4 w-4 rounded accent-[#0F284E]"
              />
              <span>{fr ? "Véhicule vedette" : "Featured Vehicle"}</span>
            </label>
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              {fr ? "Annuler" : "Cancel"}
            </button>
            <button
              type="submit"
              disabled={isSaving || isUploadingImage}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F284E] hover:bg-[#1A3E72] px-5 py-2.5 font-bold text-white disabled:opacity-50 cursor-pointer"
            >
              {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>
                {isSaving
                  ? fr
                    ? "Enregistrement..."
                    : "Saving..."
                  : form.id
                    ? fr
                      ? "Enregistrer"
                      : "Save Changes"
                    : fr
                      ? "Ajouter le véhicule"
                      : "Save & Add Vehicle"}
              </span>
            </button>
          </div>
        </form>
      </AdminModal>

      {/* DELETE CONFIRMATION */}
      <ConfirmDialog
        isOpen={Boolean(vehicleToDelete)}
        title={fr ? "Supprimer ce véhicule ?" : "Delete this vehicle?"}
        description={
          vehicleToDelete
            ? fr
              ? `« ${vehicleToDelete.name} » sera définitivement supprimé de votre flotte.`
              : `"${vehicleToDelete.name}" will be permanently removed from your fleet inventory.`
            : ""
        }
        confirmLabel={fr ? "Supprimer" : "Delete Vehicle"}
        cancelLabel={fr ? "Annuler" : "Cancel"}
        isLoading={isDeleting}
        onConfirm={confirmDeleteVehicle}
        onCancel={() => setVehicleToDelete(null)}
      />
    </div>
  );
}
