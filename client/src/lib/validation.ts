import { z } from "zod";

// Phone number validation
export const phoneSchema = z.string()
  .regex(/^[0-9+\-\s()]{10,15}$/, "Phone number must be 10-15 digits")
  .transform(val => val.replace(/[^0-9]/g, ''))
  .refine(val => val.length >= 10 && val.length <= 15, "Phone number must be 10-15 digits");

// Email validation (optional)
export const emailSchema = z.string()
  .email("Invalid email address")
  .optional()
  .or(z.literal(""))
  .transform(val => val === "" ? undefined : val);

// Budget validation
export const budgetSchema = z.object({
  budgetMin: z.number().min(0, "Budget min must be non-negative").optional(),
  budgetMax: z.number().min(0, "Budget max must be non-negative").optional(),
}).refine(
  (data) => {
    if (data.budgetMin && data.budgetMax) {
      return data.budgetMax >= data.budgetMin;
    }
    return true;
  },
  {
    message: "Budget max must be greater than or equal to budget min",
    path: ["budgetMax"],
  }
);

// BHK conditional validation
export const bhkConditionalSchema = z.object({
  propertyType: z.enum(['Apartment', 'Villa', 'Plot', 'Office', 'Retail']),
  bhk: z.enum(['1', '2', '3', '4', 'Studio']).optional(),
}).refine(
  (data) => {
    if (data.propertyType === 'Apartment' || data.propertyType === 'Villa') {
      return !!data.bhk;
    }
    return true;
  },
  {
    message: "BHK is required for apartments and villas",
    path: ["bhk"],
  }
);

// Full name validation
export const nameSchema = z.string()
  .min(2, "Name must be at least 2 characters")
  .max(80, "Name must be at most 80 characters")
  .regex(/^[a-zA-Z\s.'-]+$/, "Name can only contain letters, spaces, dots, hyphens, and apostrophes");

// Notes validation
export const notesSchema = z.string()
  .max(1000, "Notes must be at most 1000 characters")
  .optional()
  .or(z.literal(""))
  .transform(val => val === "" ? undefined : val);

// Tags validation
export const tagsSchema = z.array(z.string().min(1)).optional();

// Date validation for filters
export const dateRangeSchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
}).refine(
  (data) => {
    if (data.startDate && data.endDate) {
      return new Date(data.startDate) <= new Date(data.endDate);
    }
    return true;
  },
  {
    message: "End date must be after start date",
    path: ["endDate"],
  }
);

// Search validation
export const searchSchema = z.string()
  .max(100, "Search term must be at most 100 characters")
  .optional()
  .transform(val => val?.trim() || undefined);

// Pagination validation
export const paginationSchema = z.object({
  page: z.coerce.number().min(1, "Page must be at least 1").default(1),
  pageSize: z.coerce.number().min(1).max(100, "Page size must be between 1 and 100").default(10),
});

// Sort validation
export const sortSchema = z.object({
  sortBy: z.enum(['fullName', 'updatedAt', 'createdAt']).default('updatedAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

// Filter validation
export const filterSchema = z.object({
  city: z.enum(['Chandigarh', 'Mohali', 'Zirakpur', 'Panchkula', 'Other']).optional(),
  propertyType: z.enum(['Apartment', 'Villa', 'Plot', 'Office', 'Retail']).optional(),
  status: z.enum(['New', 'Qualified', 'Contacted', 'Visited', 'Negotiation', 'Converted', 'Dropped']).optional(),
  timeline: z.enum(['0-3m', '3-6m', '>6m', 'Exploring']).optional(),
});

// Form field validation helper
export function validateField<T>(
  schema: z.ZodSchema<T>,
  value: unknown
): { isValid: boolean; error?: string; data?: T } {
  try {
    const data = schema.parse(value);
    return { isValid: true, data };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        isValid: false,
        error: error.errors[0]?.message || "Validation error",
      };
    }
    return { isValid: false, error: "Unknown validation error" };
  }
}

// Async field validation with debounce
export function createAsyncValidator<T>(
  schema: z.ZodSchema<T>,
  delay: number = 300
) {
  let timeoutId: NodeJS.Timeout;
  
  return (value: unknown): Promise<{ isValid: boolean; error?: string; data?: T }> => {
    return new Promise((resolve) => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        resolve(validateField(schema, value));
      }, delay);
    });
  };
}
