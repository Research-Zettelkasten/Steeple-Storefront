import { sql } from 'drizzle-orm'
import { sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const inquiries = sqliteTable('project_inquiries', {
  id: text('id').primaryKey(),
  receivedAt: text('received_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  name: text('name').notNull(),
  email: text('email').notNull(),
  organization: text('organization').notNull(),
  interests: text('interests').notNull(),
  notes: text('notes').notNull(),
})

export const pricing = sqliteTable('studio_pricing', {
  key: text('key').primaryKey(),
  revision: text('revision').notNull(),
  rates: text('rates').notNull(),
  ownerId: text('owner_id').notNull(),
  updatedAt: text('updated_at').notNull().default(sql`CURRENT_TIMESTAMP`),
})
