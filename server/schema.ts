import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
export const members = sqliteTable("members", {
  id: text().primaryKey(),
  fingerprint: text().unique().notNull(),
  name: text().notNull(),
  role: text().notNull().default("learner"),
  created: integer().notNull(),
  rev: integer().notNull().default(0),
  progress: text().notNull(),
});
export const sessions = sqliteTable("sessions", {
  digest: text().primaryKey(),
  member: text().notNull(),
  expires: integer().notNull(),
});
