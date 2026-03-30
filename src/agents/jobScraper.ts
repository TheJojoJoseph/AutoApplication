import { chromium, Browser, Page } from 'playwright';
import { logger } from '../utils/logger.js';
import { hasApplied } from '../db/tracker.js';
import Anthropic from '@anthropic-ai/sdk';
import { retry } from '../utils/retry.js';
import { Profile } from './profileParser.js';

export interface Job {
  title: string;
  company: string;
  location: string;
  job_url: string;
  posted_date?: string;
  description: string;
  application_method: 'email' | 'form' | 'linkedin_easy_apply';
  contact_email?: string;
  hiring_manager?: string;
  fit_score?: number;
}

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export async function scrapeJobs(
  boardUrl: string,
  profile: Profile,
  maxJobs: number = 10,
  headless: boolean = true
): Promise<Job[]> {
  logger.info(`Scraping jobs from: ${boardUrl}`);

  const browser = await chromium.launch({ headless });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    await page.goto(boardUrl, { waitUntil: 'networkidle', timeout: 60000 });

    await page.waitForTimeout(2000);

    const jobs: Job[] = [];
    let processedUrls = new Set<string>();

    while (jobs.length < maxJobs) {
      const jobCards = await extractJobCards(page);
      logger.info(`Found ${jobCards.length} job cards on current page`);

      for (const card of jobCards) {
        if (jobs.length >= maxJobs) break;
        if (processedUrls.has(card.job_url)) continue;

        const alreadyApplied = await hasApplied(card.job_url);
        if (alreadyApplied) {
          logger.info(`Already applied to: ${card.title} at ${card.company}`);
          continue;
        }

        processedUrls.add(card.job_url);

        try {
          const jobDetails = await scrapeJobDetails(browser, card);

          const fitScore = await calculateFitScore(profile, jobDetails);
          jobDetails.fit_score = fitScore;

          if (fitScore >= 0.6) {
            jobs.push(jobDetails);
            logger.success(`Added job: ${jobDetails.title} at ${jobDetails.company} (fit: ${fitScore.toFixed(2)})`);
          } else {
            logger.info(`Skipped job (low fit ${fitScore.toFixed(2)}): ${jobDetails.title}`);
          }
        } catch (error) {
          logger.error(`Failed to scrape job details: ${(error as Error).message}`);
        }

        await page.waitForTimeout(1000 + Math.random() * 2000);
      }

      const hasNext = await goToNextPage(page);
      if (!hasNext) {
        logger.info('No more pages to scrape');
        break;
      }

      await page.waitForTimeout(2000);
    }

    return jobs;
  } finally {
    await browser.close();
  }
}

async function extractJobCards(page: Page): Promise<Partial<Job>[]> {
  return await page.evaluate(() => {
    const cards: Partial<any>[] = [];

    const selectors = [
      'li.jobs-search-results__list-item',
      '.job-card',
      '[data-job-id]',
      'article[data-testid*="job"]',
      '.job-listing',
    ];

    let elements: Element[] = [];
    for (const selector of selectors) {
      elements = Array.from(document.querySelectorAll(selector));
      if (elements.length > 0) break;
    }

    for (const el of elements) {
      const titleEl = el.querySelector('h3, .job-title, [class*="title"]');
      const companyEl = el.querySelector('.company-name, [class*="company"]');
      const locationEl = el.querySelector('.location, [class*="location"]');
      const linkEl = el.querySelector('a[href*="job"]') as HTMLAnchorElement;

      if (titleEl && linkEl) {
        cards.push({
          title: titleEl.textContent?.trim() || '',
          company: companyEl?.textContent?.trim() || 'Unknown',
          location: locationEl?.textContent?.trim() || 'Remote',
          job_url: linkEl.href,
        });
      }
    }

    return cards;
  });
}

async function scrapeJobDetails(browser: Browser, card: Partial<Job>): Promise<Job> {
  const page = await browser.newPage();

  try {
    await page.goto(card.job_url!, { waitUntil: 'networkidle', timeout: 60000 });
    await page.waitForTimeout(1000);

    const details = await page.evaluate(() => {
      const descriptionSelectors = [
        '.job-description',
        '[class*="description"]',
        '.show-more-less-html',
        'article',
        'main',
      ];

      let description = '';
      for (const selector of descriptionSelectors) {
        const el = document.querySelector(selector);
        if (el && el.textContent && el.textContent.length > 100) {
          description = el.textContent.trim();
          break;
        }
      }

      const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
      const emails = description.match(emailRegex);

      const hasEasyApply = document.querySelector('[aria-label*="Easy Apply"]') !== null;
      const hasApplyButton = document.querySelector('button[class*="apply"], a[class*="apply"]') !== null;

      let applicationMethod: 'email' | 'form' | 'linkedin_easy_apply' = 'form';
      if (hasEasyApply) {
        applicationMethod = 'linkedin_easy_apply';
      } else if (emails && emails.length > 0) {
        applicationMethod = 'email';
      }

      return {
        description,
        contact_email: emails?.[0],
        application_method: applicationMethod,
      };
    });

    return {
      title: card.title!,
      company: card.company!,
      location: card.location!,
      job_url: card.job_url!,
      posted_date: card.posted_date,
      description: details.description,
      application_method: details.application_method,
      contact_email: details.contact_email,
    };
  } finally {
    await page.close();
  }
}

async function goToNextPage(page: Page): Promise<boolean> {
  try {
    const nextButton = await page.locator('button:has-text("Next"), a:has-text("Next"), [aria-label*="Next"]').first();

    if (await nextButton.isVisible({ timeout: 2000 })) {
      await nextButton.click();
      await page.waitForTimeout(2000);
      return true;
    }

    const currentScroll = await page.evaluate(() => window.scrollY);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(2000);
    const newScroll = await page.evaluate(() => window.scrollY);

    return newScroll > currentScroll;
  } catch {
    return false;
  }
}

async function calculateFitScore(profile: Profile, job: Job): Promise<number> {
  const prompt = `CANDIDATE PROFILE:
Skills: ${profile.skills.join(', ')}
Target Roles: ${profile.target_roles.join(', ')}
Recent Experience: ${profile.experience[0]?.title || 'N/A'}

JOB POSTING:
Title: ${job.title}
Company: ${job.company}
Description: ${job.description.substring(0, 1000)}

Rate the fit between this candidate and job on a scale of 0.0 to 1.0.
Consider: skill match, role alignment, experience level.
Respond with ONLY a number between 0.0 and 1.0, nothing else.`;

  const score = await retry(async () => {
    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 100,
      messages: [{
        role: 'user',
        content: prompt,
      }],
    });

    const content = message.content[0];
    if (content.type !== 'text') {
      throw new Error('Unexpected response type');
    }

    const scoreText = content.text.trim();
    const parsed = parseFloat(scoreText);

    if (isNaN(parsed) || parsed < 0 || parsed > 1) {
      throw new Error(`Invalid score: ${scoreText}`);
    }

    return parsed;
  });

  return score;
}
