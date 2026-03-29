import {
  pgTable,
  text,
  integer,
  timestamp,
  boolean,
  pgEnum,
  uuid,
  primaryKey,
} from "drizzle-orm/pg-core";
import type { AdapterAccountType } from "next-auth/adapters";

// ──────────────────────────────────────────────
// ENUMS
// ──────────────────────────────────────────────

export const userRoleEnum = pgEnum("user_role", ["user", "admin"]);
export const tierEnum = pgEnum("tier", ["free", "starter", "pro", "business"]);
export const generationStatusEnum = pgEnum("generation_status", [
  "pending",
  "processing",
  "completed",
  "failed",
]);
export const aiProviderEnum = pgEnum("ai_provider", [
  "stability",
  "falai",
  "gemini",
  "openai",
]);
export const orderStatusEnum = pgEnum("order_status", [
  "pending",
  "completed",
  "failed",
  "refunded",
]);

// ──────────────────────────────────────────────
// AUTH TABLES (NextAuth.js v5 / Drizzle Adapter)
// ──────────────────────────────────────────────

export const users = pgTable("users", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name"),
  email: text("email").unique(),
  emailVerified: timestamp("email_verified", { mode: "date" }),
  image: text("image"),
  role: userRoleEnum("role").default("user").notNull(),
  tier: tierEnum("tier").default("free").notNull(),
  credits: integer("credits").default(10).notNull(),
  isBanned: boolean("is_banned").default(false).notNull(),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { mode: "date" }).defaultNow().notNull(),
});

export const accounts = pgTable(
  "accounts",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").$type<AdapterAccountType>().notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("provider_account_id").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (account) => [
    primaryKey({ columns: [account.provider, account.providerAccountId] }),
  ]
);

export const sessions = pgTable("sessions", {
  sessionToken: text("session_token").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
});

export const verificationTokens = pgTable(
  "verification_tokens",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (vt) => [primaryKey({ columns: [vt.identifier, vt.token] })]
);

// ──────────────────────────────────────────────
// STYLE CATALOG
// ──────────────────────────────────────────────

export const styles = pgTable("styles", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  description: text("description"),
  category: text("category").notNull(),
  sampleImageUrl: text("sample_image_url").notNull(),
  hiddenPrompt: text("hidden_prompt").notNull(),
  negativePrompt: text("negative_prompt"),
  provider: aiProviderEnum("provider").default("stability").notNull(),
  creditCost: integer("credit_cost").default(1).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  isTrending: boolean("is_trending").default(false).notNull(),
  totalGenerations: integer("total_generations").default(0).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { mode: "date" }).defaultNow().notNull(),
});

// ──────────────────────────────────────────────
// GENERATIONS
// ──────────────────────────────────────────────

export const generations = pgTable("generations", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  styleId: uuid("style_id").references(() => styles.id, {
    onDelete: "set null",
  }),
  styleName: text("style_name").notNull(),
  inputImageUrl: text("input_image_url"),
  outputImageUrl: text("output_image_url"),
  provider: aiProviderEnum("provider").notNull(),
  creditsCost: integer("credits_cost").notNull(),
  status: generationStatusEnum("status").default("pending").notNull(),
  errorMessage: text("error_message"),
  isPublic: boolean("is_public").default(false).notNull(),
  collectionName: text("collection_name"),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
});

// ──────────────────────────────────────────────
// CREDIT TRANSACTIONS
// ──────────────────────────────────────────────

export const creditTransactions = pgTable("credit_transactions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  amount: integer("amount").notNull(), // positive = credit, negative = debit
  reason: text("reason").notNull(),
  generationId: uuid("generation_id").references(() => generations.id, {
    onDelete: "set null",
  }),
  orderId: uuid("order_id"),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
});

// ──────────────────────────────────────────────
// ORDERS (Stripe)
// ──────────────────────────────────────────────

export const orders = pgTable("orders", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  stripeSessionId: text("stripe_session_id").unique(),
  stripeSubscriptionId: text("stripe_subscription_id"),
  priceId: text("price_id"),
  amount: integer("amount").notNull(), // in cents
  credits: integer("credits"), // null for subscriptions
  status: orderStatusEnum("status").default("pending").notNull(),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
});

// ──────────────────────────────────────────────
// TYPES
// ──────────────────────────────────────────────

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Style = typeof styles.$inferSelect;
export type NewStyle = typeof styles.$inferInsert;
export type Generation = typeof generations.$inferSelect;
export type NewGeneration = typeof generations.$inferInsert;
export type CreditTransaction = typeof creditTransactions.$inferSelect;
export type Order = typeof orders.$inferSelect;
