import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name is too short"),
  email: z.string().trim().email("Invalid email address"),
  password: z.string()
    .min(8, "Password must be at least 8 characters")
    .refine(
      (value) => new TextEncoder().encode(value).length <= 72,
      "Password is too long"
    ),
});
export const recipeItemSchema = z.object({
  ingredientId: z.string().trim().min(1, "Ingredient is required"),

  quantity: z.number()
    .positive("Quantity must be greater than zero")
    .max(9999999.999)
    .multipleOf(0.001),

  unit: z.string().trim().min(1, "Unit is required"),
});

export const recipeSchema = z.object({
  name: z.string().trim().min(2, "Recipe name is too short"),

  description: z.string().trim().optional(),

  yield: z.number()
    .int("Yield must be a whole number")
    .positive("Yield must be greater than zero"),

  items: z.array(recipeItemSchema)
    .min(1, "At least one ingredient is required")
    .refine(
      (items) =>
        new Set(items.map((item) => item.ingredientId)).size === items.length,
      "Duplicate ingredients are not allowed"
    ),
});

export const updateRecipeSchema = recipeSchema.partial();
