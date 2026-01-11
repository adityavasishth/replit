import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import OpenAI from "openai";
import PDFDocument from "pdfkit";

// Setup OpenAI client using Replit AI integration env vars
const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY || "dummy",
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL || "https://api.openai.com/v1",
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Create Story Endpoint
  app.post(api.stories.create.path, async (req, res) => {
    try {
      const input = api.stories.create.input.parse(req.body);
      
      // Construct prompt for the LLM
      const prompt = `
        You are a gentle, warm children's story author.
        Create a story for a child with these details:
        Name: ${input.childName}
        Age: ${input.childAge}
        Has Sibling: ${input.hasSibling ? "Yes (Brother)" : "No"}
        Theme Category: ${input.themeCategory}
        Specific Problem/Context: ${input.specificProblem}
        Interests: ${input.interests || "General stuff"}
        Tone: ${input.tone}
        Page Count: ${input.pageCount} (approximate pages of text)

        OUTPUT FORMAT: JSON ONLY with this structure:
        {
          "title": "string",
          "target_age": "string",
          "core_child_values": ["string"],
          "pages": [
            {
              "page": 1,
              "text": "1-2 short sentences",
              "image_description": "simple description"
            }
          ],
          "parent_modeling_notes": [
            "note 1", "note 2"
          ]
        }

        STORY RULES:
        - Simple English for age ${input.childAge}.
        - No villains, fear, or shame.
        - Gentle guidance.
        - IMPORTANT: If the page count is ${input.pageCount}, try to have roughly that many pages in the array, or at least 15+ for a decent length.
      `;

      const response = await openai.chat.completions.create({
        model: "gpt-4o", // Using a high quality model
        messages: [
          { role: "system", content: "You are a helpful assistant that outputs JSON." },
          { role: "user", content: prompt }
        ],
        response_format: { type: "json_object" }
      });

      const content = JSON.parse(response.choices[0].message.content || "{}");

      const story = await storage.createStory({
        ...input,
        storyContent: content
      });

      res.status(201).json(story);

    } catch (err) {
      console.error("Story generation error:", err);
      if (err instanceof z.ZodError) {
        res.status(400).json({
          message: "Validation failed",
          field: err.errors[0].path.join('.')
        });
      } else {
        res.status(500).json({ message: "Failed to generate story" });
      }
    }
  });

  // Get PDF Endpoint
  app.get(api.stories.getPdf.path, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const story = await storage.getStory(id);

      if (!story || !story.storyContent) {
        return res.status(404).json({ message: "Story not found" });
      }

      const content = story.storyContent;
      const doc = new PDFDocument({ size: 'A4', margin: 50 });

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${content.title.replace(/[^a-z0-9]/gi, '_')}.pdf"`);

      doc.pipe(res);

      // Cover Page
      doc.fontSize(30).text(content.title, { align: 'center' });
      doc.moveDown();
      doc.fontSize(14).text(`For ${story.childName}`, { align: 'center' });
      doc.moveDown(2);
      doc.fontSize(12).text("A gentle story for growing together", { align: 'center', oblique: true });
      doc.addPage();

      // Story Pages
      content.pages.forEach((page: any) => {
        // Placeholder for image
        doc.rect(50, 50, 500, 300).fill('#f0f0f0'); // Light gray box
        doc.fillColor('#000000');
        doc.fontSize(10).text(`[Illustration: ${page.image_description}]`, 60, 200, { width: 480, align: 'center' });
        
        // Text
        doc.fontSize(20).text(page.text, 50, 400, { width: 500, align: 'center' });
        
        doc.addPage();
      });

      // Parent Notes
      doc.fontSize(18).text("Note for Parents", { underline: true });
      doc.moveDown();
      doc.fontSize(12);
      content.parent_modeling_notes.forEach((note: string) => {
        doc.text(`• ${note}`);
        doc.moveDown(0.5);
      });

      doc.end();

    } catch (err) {
      console.error("PDF generation error:", err);
      res.status(500).json({ message: "Failed to generate PDF" });
    }
  });

  return httpServer;
}
