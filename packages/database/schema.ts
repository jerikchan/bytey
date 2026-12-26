import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
const timestamps = () => ({
  createdAt: integer("createdAt", { mode: "timestamp_ms" }).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp_ms" }).notNull(),
});
const id = () => text("id").primaryKey();
const time = (name: string) => integer(name, { mode: "timestamp_ms" });
export const user = sqliteTable("user", {
  id: id(),
  name: text().notNull(),
  email: text().notNull().unique(),
  emailVerified: integer("emailVerified", { mode: "boolean" }).notNull(),
  image: text(),
  ...timestamps(),
});
const owner = () =>
  text("userId")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });
export const session = sqliteTable("session", {
  id: id(),
  token: text().notNull().unique(),
  expiresAt: time("expiresAt").notNull(),
  ipAddress: text(),
  userAgent: text(),
  userId: owner(),
  ...timestamps(),
});
export const account = sqliteTable("account", {
  id: id(),
  accountId: text().notNull(),
  providerId: text().notNull(),
  userId: owner(),
  accessToken: text(),
  refreshToken: text(),
  idToken: text(),
  scope: text(),
  password: text(),
  accessTokenExpiresAt: time("accessTokenExpiresAt"),
  refreshTokenExpiresAt: time("refreshTokenExpiresAt"),
  ...timestamps(),
});
export const verification = sqliteTable("verification", {
  id: id(),
  identifier: text().notNull(),
  value: text().notNull(),
  expiresAt: time("expiresAt").notNull(),
  ...timestamps(),
});
