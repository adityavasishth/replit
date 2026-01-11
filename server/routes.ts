import type { Express } from "express";
import { type Server } from "http";
import { storage, jobStore } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import OpenAI from "openai";
import PDFDocument from "pdfkit";
import { batchProcess } from "./replit_integrations/batch";
import type { StoryContent } from "@shared/schema";
import { randomUUID } from "crypto";
import { sendStoryEmail } from "./email";

async function generatePdfBuffer(content: StoryContent): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const pdfChunks: Buffer[] = [];
      const doc = new PDFDocument({ size: 'A4', margin: 50 });
      
      doc.on('data', (chunk: Buffer) => pdfChunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(pdfChunks)));
      doc.on('error', reject);

      doc.fontSize(36).font('Helvetica-Bold').text(content.title, { align: 'center' });
      doc.moveDown(0.5);
      doc.fontSize(18).font('Helvetica').text(`A story featuring ${content.protagonist_name}`, { align: 'center' });
      doc.moveDown(2);
      doc.fontSize(14).text(`Age: ${content.target_age}`, { align: 'center' });
      doc.moveDown(0.5);
      doc.fontSize(12).text(content.core_child_values.join(' • '), { align: 'center' });
      doc.moveDown(3);
      doc.fontSize(14).font('Helvetica-Oblique').text("A gentle story for growing together", { align: 'center' });

      for (const page of content.pages) {
        doc.addPage();
        
        if (page.imageBase64) {
          try {
            const imageBuffer = Buffer.from(page.imageBase64, 'base64');
            doc.image(imageBuffer, 50, 50, { 
              fit: [495, 350],
              align: 'center'
            });
          } catch {
            doc.rect(50, 50, 495, 350).fill('#f0f8ff');
            doc.fillColor('#666666');
            doc.fontSize(10).text(`[${page.image_description}]`, 60, 200, { width: 475, align: 'center' });
          }
        } else {
          doc.rect(50, 50, 495, 350).fill('#f0f8ff');
          doc.fillColor('#666666');
          doc.fontSize(10).text(`[${page.image_description}]`, 60, 200, { width: 475, align: 'center' });
        }
        
        doc.fillColor('#000000');
        doc.fontSize(22).font('Helvetica').text(page.text, 50, 430, { 
          width: 495, 
          align: 'center',
          lineGap: 8
        });
        
        doc.fontSize(10).text(`${page.page}`, 0, 780, { align: 'center' });
      }

      doc.addPage();
      doc.fontSize(24).font('Helvetica-Bold').text("Note for Parents", { align: 'center' });
      doc.moveDown(2);
      doc.fontSize(14).font('Helvetica');
      
      content.parent_modeling_notes.forEach((note: string) => {
        doc.text(`• ${note}`, { indent: 20 });
        doc.moveDown(1);
      });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY || "dummy",
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL || "https://api.openai.com/v1",
});

async function generateIllustration(description: string, childAge: number): Promise<string> {
  const ageDescription = childAge <= 3 ? "toddler (2-3 years old)" 
    : childAge <= 5 ? "young child (4-5 years old)"
    : childAge <= 7 ? "child (6-7 years old)"
    : childAge <= 10 ? "older child (8-10 years old)"
    : "preteen (11-12 years old)";
  
  const prompt = `Children's book illustration, soft watercolor style, gentle and warm colors, simple shapes, child-friendly. The main character is a ${ageDescription} with age-appropriate features and proportions. Scene: ${description}. No text in image.`;
  
  const response = await openai.images.generate({
    model: "gpt-image-1",
    prompt,
    n: 1,
    size: "1024x1024",
  });
  
  return response.data?.[0]?.b64_json || "";
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  app.post(api.stories.create.path, async (req, res) => {
    try {
      const input = api.stories.create.input.parse(req.body);
      
      const jobId = randomUUID();
      const pageCount = input.pageCount ?? 20;
      const totalSteps = pageCount + 1;
      jobStore.create(jobId, totalSteps);
      
      res.status(202).json({ jobId });
      
      const asyncInput = {
        childName: input.childName,
        childAge: input.childAge,
        hasSibling: input.hasSibling ?? null,
        storyStyle: input.storyStyle ?? "gentle-guidance",
        specificProblem: input.specificProblem,
        interests: input.interests ?? null,
        pageCount: pageCount
      };
      
      generateStoryAsync(jobId, asyncInput).catch(err => {
        console.error("Async story generation failed:", err);
        jobStore.update(jobId, { 
          status: 'failed', 
          error: 'Story generation failed. Please try again.' 
        });
      });

    } catch (err) {
      console.error("Story generation error:", err);
      if (err instanceof z.ZodError) {
        res.status(400).json({
          message: "Validation failed",
          field: err.errors[0].path.join('.')
        });
      } else {
        res.status(500).json({ message: "Failed to start story generation" });
      }
    }
  });

  app.get(api.stories.getJobStatus.path, async (req, res) => {
    const job = jobStore.get(req.params.jobId);
    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }
    res.json(job);
  });

  app.get(api.stories.getPdf.path, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const story = await storage.getStory(id);

      if (!story || !story.storyContent) {
        return res.status(404).json({ message: "Story not found" });
      }

      const content = story.storyContent as StoryContent;
      const doc = new PDFDocument({ size: 'A4', margin: 50 });

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${content.title.replace(/[^a-z0-9]/gi, '_')}.pdf"`);

      doc.pipe(res);

      doc.fontSize(36).font('Helvetica-Bold').text(content.title, { align: 'center' });
      doc.moveDown(0.5);
      doc.fontSize(18).font('Helvetica').text(`A story featuring ${content.protagonist_name}`, { align: 'center' });
      doc.moveDown(2);
      doc.fontSize(14).text(`Age: ${content.target_age}`, { align: 'center' });
      doc.moveDown(0.5);
      doc.fontSize(12).text(content.core_child_values.join(' • '), { align: 'center' });
      doc.moveDown(3);
      doc.fontSize(14).font('Helvetica-Oblique').text("A gentle story for growing together", { align: 'center' });

      for (const page of content.pages) {
        doc.addPage();
        
        if (page.imageBase64) {
          try {
            const imageBuffer = Buffer.from(page.imageBase64, 'base64');
            doc.image(imageBuffer, 50, 50, { 
              fit: [495, 350],
              align: 'center'
            });
          } catch (imgErr) {
            doc.rect(50, 50, 495, 350).fill('#f0f8ff');
            doc.fillColor('#666666');
            doc.fontSize(10).text(`[${page.image_description}]`, 60, 200, { width: 475, align: 'center' });
          }
        } else {
          doc.rect(50, 50, 495, 350).fill('#f0f8ff');
          doc.fillColor('#666666');
          doc.fontSize(10).text(`[${page.image_description}]`, 60, 200, { width: 475, align: 'center' });
        }
        
        doc.fillColor('#000000');
        doc.fontSize(22).font('Helvetica').text(page.text, 50, 430, { 
          width: 495, 
          align: 'center',
          lineGap: 8
        });
        
        doc.fontSize(10).text(`${page.page}`, 0, 780, { align: 'center' });
      }

      doc.addPage();
      doc.fontSize(24).font('Helvetica-Bold').text("Note for Parents", { align: 'center' });
      doc.moveDown(2);
      doc.fontSize(14).font('Helvetica');
      
      content.parent_modeling_notes.forEach((note: string) => {
        doc.text(`• ${note}`, { indent: 20 });
        doc.moveDown(1);
      });

      doc.end();

    } catch (err) {
      console.error("PDF generation error:", err);
      res.status(500).json({ message: "Failed to generate PDF" });
    }
  });

  app.post(api.stories.sendEmail.path, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { email } = api.stories.sendEmail.input.parse(req.body);
      
      const story = await storage.getStory(id);
      if (!story || !story.storyContent) {
        return res.status(404).json({ message: "Story not found" });
      }

      const content = story.storyContent as StoryContent;
      
      const pdfBuffer = await generatePdfBuffer(content);
      await sendStoryEmail(email, content.title, content.protagonist_name, pdfBuffer);

      res.json({ message: "Story sent to your email!" });

    } catch (err) {
      console.error("Email sending error:", err);
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid email address", field: "email" });
      } else {
        res.status(500).json({ message: "Failed to send email. Please try again." });
      }
    }
  });

  return httpServer;
}

const STORY_STYLES: Record<string, { theme: string; tone: string }> = {
  "gentle-guidance": { theme: "Behavioral guidance with emotional support", tone: "Gentle & comforting" },
  "brave-adventure": { theme: "Courage and overcoming fears", tone: "Encouraging & motivating" },
  "curious-explorer": { theme: "Learning and discovery", tone: "Curious & imaginative" },
  "playful-lessons": { theme: "Life lessons through fun", tone: "Silly & playful" },
  "calm-feelings": { theme: "Emotional regulation and mindfulness", tone: "Gentle & soothing" },
  "kind-heart": { theme: "Kindness, sharing and empathy", tone: "Warm & nurturing" },
};

async function generateStoryAsync(jobId: string, input: {
  childName: string;
  childAge: number;
  hasSibling: boolean | null;
  storyStyle: string;
  specificProblem: string;
  interests: string | null;
  pageCount: number;
}) {
  const pageCount = input.pageCount || 20;
  const style = STORY_STYLES[input.storyStyle] || STORY_STYLES["gentle-guidance"];
  
  jobStore.update(jobId, { 
    status: 'generating_text', 
    currentStep: 0,
    message: 'Creating your story text...' 
  });

  const prompt = `
    You are a creative, imaginative children's story author known for original and engaging narratives.
    
    Create a completely ORIGINAL story with these parameters:
    - Target Age: ${input.childAge} years old
    - Has Sibling: ${input.hasSibling ? "Yes (include sibling dynamics)" : "No"}
    - Theme: ${style.theme}
    - Challenge to address: ${input.specificProblem}
    - Child's interests (for inspiration only): ${input.interests || "General adventures"}
    - Tone: ${style.tone}
    - Pages: ${pageCount}

    CRITICAL RULES:
    1. CREATE A FICTIONAL PROTAGONIST - Invent a whimsical, memorable name for the main character (like "Pip", "Luna", "Milo", "Rosie", "Finn"). DO NOT use "${input.childName}" or any variation of it.
    2. BE CREATIVE - Don't just reuse examples from the challenge description. Create 3-4 NEW, original scenarios that teach the same lesson in creative ways.
    3. AGE-APPROPRIATE DEPICTION - The protagonist should be depicted as a ${input.childAge}-year-old child in all image descriptions. Include specific age-appropriate details (height, activities, expressions typical of this age).
    4. VARIED SETTINGS - Use diverse, imaginative locations (garden, treehouse, kitchen, park, cozy bedroom).
    5. SENSORY DETAILS - Include colors, textures, sounds in descriptions.

    OUTPUT FORMAT: JSON ONLY with this structure:
    {
      "title": "Creative story title",
      "protagonist_name": "The fictional character name you invented",
      "target_age": "${input.childAge}",
      "core_child_values": ["value1", "value2", "value3"],
      "pages": [
        {
          "page": 1,
          "text": "1-2 short sentences in simple English",
          "image_description": "Detailed watercolor illustration description featuring a ${input.childAge}-year-old child named [protagonist_name]. Include setting, colors, expressions, and actions."
        }
      ],
      "parent_modeling_notes": [
        "Practical tip 1 for parents",
        "Practical tip 2 for parents"
      ]
    }

    STORY QUALITY GUIDELINES:
    - Simple vocabulary appropriate for age ${input.childAge}
    - No villains, fear, shame, or negative consequences
    - Gentle, positive guidance through example
    - Each page should advance the story meaningfully
    - End with a warm, hopeful conclusion
    - Image descriptions must specify the child's age (${input.childAge} years old) for accurate illustration
  `;

  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      { role: "system", content: "You are a creative children's book author. Output valid JSON only." },
      { role: "user", content: prompt }
    ],
    response_format: { type: "json_object" },
    temperature: 0.9,
  });

  const content: StoryContent = JSON.parse(response.choices[0].message.content || "{}");
  
  const actualTotalSteps = content.pages.length + 1;

  jobStore.update(jobId, { 
    status: 'generating_images', 
    currentStep: 1,
    totalSteps: actualTotalSteps,
    message: `Painting illustrations... (0/${content.pages.length})` 
  });

  let completedImages = 0;
  const pagesWithImages = await batchProcess(
    content.pages,
    async (page) => {
      try {
        const imageBase64 = await generateIllustration(page.image_description, input.childAge);
        completedImages++;
        jobStore.update(jobId, { 
          currentStep: 1 + completedImages,
          message: `Painting illustrations... (${completedImages}/${content.pages.length})` 
        });
        return { ...page, imageBase64 };
      } catch (err) {
        console.error(`Failed to generate image for page ${page.page}:`, err);
        completedImages++;
        jobStore.update(jobId, { 
          currentStep: 1 + completedImages,
          message: `Painting illustrations... (${completedImages}/${content.pages.length})` 
        });
        return { ...page, imageBase64: "" };
      }
    },
    { concurrency: 4, retries: 3 }
  );

  content.pages = pagesWithImages;

  const story = await storage.createStory({
    ...input,
    storyContent: content
  });

  jobStore.update(jobId, { 
    status: 'completed', 
    currentStep: actualTotalSteps,
    totalSteps: actualTotalSteps,
    message: 'Story complete!',
    storyId: story.id
  });
}
