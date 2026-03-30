import Anthropic from '@anthropic-ai/sdk';
import * as pdfjsLib from 'pdfjs-dist';
import { readFileSync } from 'fs';
import { z } from 'zod';
import { logger } from '../utils/logger.js';
import { retry } from '../utils/retry.js';

const ProfileSchema = z.object({
  name: z.string(),
  email: z.string().email(),
  phone: z.string().optional(),
  skills: z.array(z.string()),
  experience: z.array(z.object({
    company: z.string(),
    title: z.string(),
    years: z.string(),
    bullets: z.array(z.string()),
  })),
  education: z.array(z.object({
    institution: z.string(),
    degree: z.string(),
    year: z.string().optional(),
  })),
  target_roles: z.array(z.string()),
  preferred_tone: z.enum(['professional', 'casual', 'technical']),
});

export type Profile = z.infer<typeof ProfileSchema>;

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export async function parsePdfResume(pdfPath: string): Promise<Profile> {
  logger.info(`Parsing PDF resume: ${pdfPath}`);
  
  const data = new Uint8Array(readFileSync(pdfPath));
  const loadingTask = pdfjsLib.getDocument({ data });
  const pdf = await loadingTask.promise;
  
  let fullText = '';
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    const pageText = textContent.items
      .map((item: any) => item.str)
      .join(' ');
    fullText += pageText + '\n';
  }
  
  logger.debug(`Extracted text length: ${fullText.length} characters`);
  
  return await extractProfileFromText(fullText);
}

export async function parseLinkedInProfile(profileText: string): Promise<Profile> {
  logger.info('Parsing LinkedIn profile text');
  return await extractProfileFromText(profileText);
}

async function extractProfileFromText(text: string): Promise<Profile> {
  const systemPrompt = `Extract a structured JSON profile from this resume or LinkedIn profile. Include:
- name: Full name
- email: Email address
- phone: Phone number (if available)
- skills: Array of technical and soft skills
- experience: Array of work experiences with company, title, years (e.g., "2020-2023"), and bullet points
- education: Array of educational background
- target_roles: Inferred target job roles based on experience
- preferred_tone: Infer communication style (professional/casual/technical) based on the content

Return ONLY valid JSON matching this structure. No markdown, no explanations.`;

  const profile = await retry(async () => {
    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 4096,
      system: systemPrompt,
      messages: [{
        role: 'user',
        content: text,
      }],
    });

    const content = message.content[0];
    if (content.type !== 'text') {
      throw new Error('Unexpected response type from Claude');
    }

    let jsonText = content.text.trim();
    if (jsonText.startsWith('```json')) {
      jsonText = jsonText.replace(/```json\n?/, '').replace(/```$/, '').trim();
    } else if (jsonText.startsWith('```')) {
      jsonText = jsonText.replace(/```\n?/, '').replace(/```$/, '').trim();
    }

    const parsed = JSON.parse(jsonText);
    return ProfileSchema.parse(parsed);
  });

  logger.success('Profile parsed successfully');
  return profile;
}
