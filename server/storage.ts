import { db } from "./db";
import { stories, type InsertStory, type Story, type JobStatus } from "@shared/schema";
import { eq } from "drizzle-orm";

export interface IStorage {
  createStory(story: InsertStory): Promise<Story>;
  getStory(id: number): Promise<Story | undefined>;
}

export class DatabaseStorage implements IStorage {
  async createStory(insertStory: InsertStory): Promise<Story> {
    const [story] = await db.insert(stories).values(insertStory).returning();
    return story;
  }

  async getStory(id: number): Promise<Story | undefined> {
    const [story] = await db.select().from(stories).where(eq(stories.id, id));
    return story;
  }
}

export const storage = new DatabaseStorage();

const jobs = new Map<string, JobStatus>();

export const jobStore = {
  create(id: string, totalSteps: number): JobStatus {
    const job: JobStatus = {
      id,
      status: 'generating_text',
      currentStep: 0,
      totalSteps,
      message: 'Starting story generation...'
    };
    jobs.set(id, job);
    return job;
  },
  
  get(id: string): JobStatus | undefined {
    return jobs.get(id);
  },
  
  update(id: string, updates: Partial<JobStatus>): void {
    const job = jobs.get(id);
    if (job) {
      Object.assign(job, updates);
    }
  },
  
  delete(id: string): void {
    jobs.delete(id);
  }
};
