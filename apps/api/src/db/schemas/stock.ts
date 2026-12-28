import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const testStock = sqliteTable("test_stock", {
  id: text("id").primaryKey(),
  units: integer("units").notNull(),
});
