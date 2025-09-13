import { sql } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  uuid,
  text,
  integer,
  pgEnum,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table for Replit Auth
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Enums for buyer schema
export const cityEnum = pgEnum('city', ['Chandigarh', 'Mohali', 'Zirakpur', 'Panchkula', 'Other']);
export const propertyTypeEnum = pgEnum('property_type', ['Apartment', 'Villa', 'Plot', 'Office', 'Retail']);
export const bhkEnum = pgEnum('bhk', ['1', '2', '3', '4', 'Studio']);
export const purposeEnum = pgEnum('purpose', ['Buy', 'Rent']);
export const timelineEnum = pgEnum('timeline', ['0-3m', '3-6m', '>6m', 'Exploring']);
export const sourceEnum = pgEnum('source', ['Website', 'Referral', 'Walk-in', 'Call', 'Other']);
export const statusEnum = pgEnum('status', ['New', 'Qualified', 'Contacted', 'Visited', 'Negotiation', 'Converted', 'Dropped']);

// Buyers table
export const buyers = pgTable("buyers", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  fullName: varchar("full_name", { length: 80 }).notNull(),
  email: varchar("email", { length: 255 }),
  phone: varchar("phone", { length: 15 }).notNull(),
  city: cityEnum("city").notNull(),
  propertyType: propertyTypeEnum("property_type").notNull(),
  bhk: bhkEnum("bhk"),
  purpose: purposeEnum("purpose").notNull(),
  budgetMin: integer("budget_min"),
  budgetMax: integer("budget_max"),
  timeline: timelineEnum("timeline").notNull(),
  source: sourceEnum("source").notNull(),
  status: statusEnum("status").notNull().default('New'),
  notes: text("notes"),
  tags: text("tags").array(),
  ownerId: varchar("owner_id").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Buyer history table for change tracking
export const buyerHistory = pgTable("buyer_history", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  buyerId: uuid("buyer_id").notNull().references(() => buyers.id, { onDelete: 'cascade' }),
  changedBy: varchar("changed_by").notNull().references(() => users.id),
  changedAt: timestamp("changed_at").defaultNow(),
  diff: jsonb("diff").notNull(), // JSON object containing changed fields
});

// Zod schemas for validation
export const insertBuyerSchema = createInsertSchema(buyers, {
  fullName: z.string().min(2, "Full name must be at least 2 characters").max(80, "Full name must be at most 80 characters"),
  email: z.string().email("Invalid email address").optional().or(z.literal("")),
  phone: z.string().regex(/^[0-9]{10,15}$/, "Phone number must be 10-15 digits"),
  budgetMin: z.number().min(0, "Budget min must be non-negative").optional(),
  budgetMax: z.number().min(0, "Budget max must be non-negative").optional(),
  notes: z.string().max(1000, "Notes must be at most 1000 characters").optional().or(z.literal("")),
  tags: z.array(z.string()).optional(),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).refine((data) => {
  // BHK required for Apartment and Villa
  if ((data.propertyType === 'Apartment' || data.propertyType === 'Villa') && !data.bhk) {
    return false;
  }
  return true;
}, {
  message: "BHK is required for Apartments and Villas",
  path: ["bhk"],
}).refine((data) => {
  // Budget max must be >= budget min when both are provided
  if (data.budgetMin && data.budgetMax && data.budgetMax < data.budgetMin) {
    return false;
  }
  return true;
}, {
  message: "Budget max must be greater than or equal to budget min",
  path: ["budgetMax"],
});

export const updateBuyerSchema = insertBuyerSchema.and(z.object({
  updatedAt: z.string().datetime().optional(), // For concurrency control
}));

export const buyerFiltersSchema = z.object({
  search: z.string().optional(),
  city: z.enum(['Chandigarh', 'Mohali', 'Zirakpur', 'Panchkula', 'Other']).optional(),
  propertyType: z.enum(['Apartment', 'Villa', 'Plot', 'Office', 'Retail']).optional(),
  status: z.enum(['New', 'Qualified', 'Contacted', 'Visited', 'Negotiation', 'Converted', 'Dropped']).optional(),
  timeline: z.enum(['0-3m', '3-6m', '>6m', 'Exploring']).optional(),
  page: z.coerce.number().min(1).default(1),
  pageSize: z.coerce.number().min(1).max(100).default(10),
  sortBy: z.enum(['updatedAt', 'fullName', 'createdAt']).default('updatedAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export const csvImportSchema = z.object({
  fullName: z.string().min(2).max(80),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().regex(/^[0-9]{10,15}$/),
  city: z.enum(['Chandigarh', 'Mohali', 'Zirakpur', 'Panchkula', 'Other']),
  propertyType: z.enum(['Apartment', 'Villa', 'Plot', 'Office', 'Retail']),
  bhk: z.enum(['1', '2', '3', '4', 'Studio']).optional().or(z.literal("")),
  purpose: z.enum(['Buy', 'Rent']),
  budgetMin: z.coerce.number().min(0).optional().or(z.literal("")),
  budgetMax: z.coerce.number().min(0).optional().or(z.literal("")),
  timeline: z.enum(['0-3m', '3-6m', '>6m', 'Exploring']),
  source: z.enum(['Website', 'Referral', 'Walk-in', 'Call', 'Other']),
  notes: z.string().max(1000).optional().or(z.literal("")),
  tags: z.string().optional().or(z.literal("")), // Comma-separated string
  status: z.enum(['New', 'Qualified', 'Contacted', 'Visited', 'Negotiation', 'Converted', 'Dropped']).default('New'),
}).refine((data) => {
  if ((data.propertyType === 'Apartment' || data.propertyType === 'Villa') && !data.bhk) {
    return false;
  }
  return true;
}, {
  message: "BHK is required for Apartments and Villas",
  path: ["bhk"],
}).refine((data) => {
  if (data.budgetMin && data.budgetMax && data.budgetMax < data.budgetMin) {
    return false;
  }
  return true;
}, {
  message: "Budget max must be greater than or equal to budget min",
  path: ["budgetMax"],
});

// Type exports
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type InsertBuyer = z.infer<typeof insertBuyerSchema>;
export type UpdateBuyer = z.infer<typeof updateBuyerSchema>;
export type Buyer = typeof buyers.$inferSelect;
export type BuyerFilters = z.infer<typeof buyerFiltersSchema>;
export type BuyerHistory = typeof buyerHistory.$inferSelect;
export type CsvImportRow = z.infer<typeof csvImportSchema>;
