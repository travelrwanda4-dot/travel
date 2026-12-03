import { z } from "zod";

const VehicleFieldsShape = {
  name: z.string().trim().min(2, "Vehicle name must be at least 2 characters."),
  subtitle: z.string().trim(),
  description: z.string().trim(),
  categoryIds: z.array(z.string().trim()),
  passengerCapacity: z.number().int().min(1).max(100).nullable(),
  luggageCapacity: z.number().int().min(0).max(100).nullable(),
  transmission: z.string().trim().nullable(),
  fuelType: z.string().trim().nullable(),
  dailyRateRwf: z.number().min(0).nullable(),
  suitableUses: z.array(z.string().trim()),
  confirmedServices: z.array(z.string().trim()),
  includedItems: z.array(z.string().trim()),
  excludedItems: z.array(z.string().trim()),
  imageUrl: z.string().trim().nullable(),
  cloudinaryPublicId: z.string().trim().nullable(),
  primaryAssetSlot: z.string().trim(),
  isPublished: z.boolean(),
  isFeatured: z.boolean(),
};

/**
 * Full creation schema with safe defaults for newly created vehicles.
 */
export const VehicleInputSchema = z.object({
  name: VehicleFieldsShape.name,
  subtitle: VehicleFieldsShape.subtitle.optional().default(""),
  description: VehicleFieldsShape.description.optional().default(""),
  categoryIds: VehicleFieldsShape.categoryIds.optional().default([]),
  passengerCapacity: VehicleFieldsShape.passengerCapacity
    .optional()
    .default(null),
  luggageCapacity: VehicleFieldsShape.luggageCapacity.optional().default(null),
  transmission: VehicleFieldsShape.transmission.optional().default(null),
  fuelType: VehicleFieldsShape.fuelType.optional().default(null),
  dailyRateRwf: VehicleFieldsShape.dailyRateRwf.optional().default(null),
  suitableUses: VehicleFieldsShape.suitableUses.optional().default([]),
  confirmedServices: VehicleFieldsShape.confirmedServices.optional().default([]),
  includedItems: VehicleFieldsShape.includedItems.optional().default([]),
  excludedItems: VehicleFieldsShape.excludedItems.optional().default([]),
  imageUrl: VehicleFieldsShape.imageUrl.optional().default(null),
  cloudinaryPublicId: VehicleFieldsShape.cloudinaryPublicId
    .optional()
    .default(null),
  primaryAssetSlot: VehicleFieldsShape.primaryAssetSlot.optional().default(""),
  isPublished: VehicleFieldsShape.isPublished.optional().default(true),
  isFeatured: VehicleFieldsShape.isFeatured.optional().default(false),
});

/**
 * Partial update schema WITHOUT defaults so omitted fields stay undefined
 * and never wipe out existing vehicle specifications during PATCH updates.
 */
export const VehicleUpdateSchema = z.object(VehicleFieldsShape).partial();

export type VehicleCreateInput = z.infer<typeof VehicleInputSchema>;
export type VehicleUpdateInput = z.infer<typeof VehicleUpdateSchema>;
