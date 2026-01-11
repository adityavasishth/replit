import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const stories = pgTable("stories", {
  id: serial("id").primaryKey(),
  childName: text("child_name").notNull(),
  childAge: integer("child_age").notNull(),
  hasSibling: boolean("has_sibling").default(false),
  themeCategory: text("theme_category").notNull(),
  specificProblem: text("specific_problem").notNull(),
  interests: text("interests"),
  tone: text("tone").default("Gentle & comforting"),
  pageCount: integer("page_count").default(20),
  storyContent: jsonb("story_content").$type<{
    title: string;
    target_age: string;
    core_child_values: string[];
    pages: { page: number; text: string; image_description: string; imageBase64?: string }[];
    parent_modeling_notes: string[];
  }>(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertStorySchema = createInsertSchema(stories).omit({ 
  id: true, 
  createdAt: true,
  storyContent: true
});

export type Story = typeof stories.$inferSelect;
export type InsertStory = z.infer<typeof insertStorySchema>;

export type StoryContent = {
  title: string;
  protagonist_name: string;
  target_age: string;
  core_child_values: string[];
  pages: { page: number; text: string; image_description: string; imageBase64?: string }[];
  parent_modeling_notes: string[];
};

export type JobStatus = {
  id: string;
  status: 'generating_text' | 'generating_images' | 'completed' | 'failed';
  currentStep: number;
  totalSteps: number;
  message: string;
  storyId?: number;
  error?: string;
};
