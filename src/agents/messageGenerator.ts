import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { logger } from '../utils/logger.js';
import { retry } from '../utils/retry.js';
import { Profile } from './profileParser.js';
import { Job } from './jobScraper.js';

const MessageSchema = z.object({
  email_subject: z.string(),
  email_body: z.string(),
  personal_message: z.string(),
});

export type GeneratedMessage = z.infer<typeof MessageSchema>;

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export async function generateApplicationMessage(
  profile: Profile,
  job: Job
): Promise<GeneratedMessage> {
  logger.info(`Generating message for: ${job.title} at ${job.company}`);

  const systemPrompt = `You are a professional job application writer. Generate highly personalized, concise, non-generic application messages. Never use generic openers like "I hope this finds you well" or "I am writing to express my interest". Be direct, specific, and compelling.`;

  const userPrompt = `CANDIDATE PROFILE:
Name: ${profile.name}
Email: ${profile.email}
Skills: ${profile.skills.join(', ')}
Recent Experience: ${profile.experience[0]?.title} at ${profile.experience[0]?.company} (${profile.experience[0]?.years})
Target Roles: ${profile.target_roles.join(', ')}
Preferred Tone: ${profile.preferred_tone}

JOB POSTING:
Title: ${job.title}
Company: ${job.company}
Location: ${job.location}
Description: ${job.description.substring(0, 1500)}
Hiring Manager: ${job.hiring_manager || 'not specified'}

Generate two things:
1. EMAIL: Subject line + body (under 200 words). Reference 2-3 specific details from the job description that match the candidate's experience. Match the candidate's tone preference. End with a clear CTA. Do NOT use generic openers.

2. PERSONAL_MESSAGE: A shorter version (under 100 words) for LinkedIn DM or an on-site message form. More conversational tone. Focus on the strongest match between candidate and role.

Return as JSON: { "email_subject": "...", "email_body": "...", "personal_message": "..." }
Return ONLY valid JSON, no markdown, no explanations.`;

  const message = await retry(async () => {
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 2048,
      system: systemPrompt,
      messages: [{
        role: 'user',
        content: userPrompt,
      }],
    });

    const content = response.content[0];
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
    return MessageSchema.parse(parsed);
  });

  logger.success(`Generated message for ${job.title}`);
  return message;
}
