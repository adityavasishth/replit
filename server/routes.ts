import type { Express } from "express";
import { type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import OpenAI from "openai";
import PDFDocument from "pdfkit";
import { batchProcess } from "./replit_integrations/batch";
import type { StoryContent } from "@shared/schema";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY || "dummy",
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL || "https://api.openai.com/v1",
});

async function generateIllustration(description: string): Promise<string> {
  const prompt = `Children's book illustration, soft watercolor style, gentle and warm colors, simple shapes, child-friendly: ${description}. No text in image.`;
  
  const response = await openai.images.generate({
    model: "gpt-image-1",
    prompt,
    n: 1,
    size: "1024x1024",
  });
  
  return response.data[0]?.b64_json || "";
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  app.post(api.stories.create.path, async (req, res) => {
    try {
      const input = api.stories.create.input.parse(req.body);
      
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
              "image_description": "simple description for a soft watercolor illustration"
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
        - Create exactly ${input.pageCount} pages.
        - Each image_description should be specific and visual, suitable for a watercolor children's book illustration.
      `;

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          { role: "system", content: "You are a helpful assistant that outputs JSON." },
          { role: "user", content: prompt }
        ],
        response_format: { type: "json_object" }
      });

      const content: StoryContent = JSON.parse(response.choices[0].message.content || "{}");

      // Generate illustrations for each page using batch processing
      const pagesWithImages = await batchProcess(
        content.pages,
        async (page) => {
          try {
            const imageBase64 = await generateIllustration(page.image_description);
            return { ...page, imageBase64 };
          } catch (err) {
            console.error(`Failed to generate image for page ${page.page}:`, err);
            return { ...page, imageBase64: "" };
          }
        },
        { concurrency: 2, retries: 3 }
      );

      content.pages = pagesWithImages;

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
      doc.fontSize(36).font('Helvetica-Bold').text(content.title, { align: 'center' });
      doc.moveDown(0.5);
      doc.fontSize(18).font('Helvetica').text(`A story for ${story.childName}`, { align: 'center' });
      doc.moveDown(2);
      doc.fontSize(14).text(`Age: ${content.target_age}`, { align: 'center' });
      doc.moveDown(0.5);
      doc.fontSize(12).text(content.core_child_values.join(' • '), { align: 'center' });
      doc.moveDown(3);
      doc.fontSize(14).font('Helvetica-Oblique').text("A gentle story for growing together", { align: 'center' });

      // Story Pages
      for (const page of content.pages) {
        doc.addPage();
        
        // Add illustration if available
        if (page.imageBase64) {
          try {
            const imageBuffer = Buffer.from(page.imageBase64, 'base64');
            doc.image(imageBuffer, 50, 50, { 
              fit: [495, 350],
              align: 'center'
            });
          } catch (imgErr) {
            // Fallback placeholder if image fails
            doc.rect(50, 50, 495, 350).fill('#f0f8ff');
            doc.fillColor('#666666');
            doc.fontSize(10).text(`[${page.image_description}]`, 60, 200, { width: 475, align: 'center' });
          }
        } else {
          // Placeholder for missing image
          doc.rect(50, 50, 495, 350).fill('#f0f8ff');
          doc.fillColor('#666666');
          doc.fontSize(10).text(`[${page.image_description}]`, 60, 200, { width: 475, align: 'center' });
        }
        
        // Story text below image
        doc.fillColor('#000000');
        doc.fontSize(22).font('Helvetica').text(page.text, 50, 430, { 
          width: 495, 
          align: 'center',
          lineGap: 8
        });
        
        // Page number
        doc.fontSize(10).text(`${page.page}`, 0, 780, { align: 'center' });
      }

      // Parent Notes Page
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

  return httpServer;
}
