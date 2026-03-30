import { chromium, Browser, Page } from 'playwright';
import { logger } from '../utils/logger.js';
import { Profile } from './profileParser.js';
import { Job } from './jobScraper.js';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { existsSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = join(__dirname, '../..');
const authStatePath = join(projectRoot, 'data', 'linkedin_auth.json');

export async function sendLinkedInDM(
  job: Job,
  message: string,
  dryRun: boolean = false
): Promise<void> {
  logger.info(`Sending LinkedIn DM for: ${job.title} at ${job.company}`);

  if (dryRun) {
    logger.info('=== DRY RUN: LinkedIn DM Preview ===');
    console.log(`Job: ${job.title} at ${job.company}`);
    console.log(`Message:\n${message}`);
    console.log('====================================\n');
    return;
  }

  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext(
    existsSync(authStatePath) ? { storageState: authStatePath } : {}
  );
  const page = await context.newPage();

  try {
    await page.goto(job.job_url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    const easyApplyButton = page.locator('button:has-text("Easy Apply")').first();
    
    if (await easyApplyButton.isVisible({ timeout: 5000 })) {
      await easyApplyButton.click();
      await page.waitForTimeout(1000);

      const messageField = page.locator('textarea[id*="message"], textarea[name*="message"]').first();
      if (await messageField.isVisible({ timeout: 3000 })) {
        await messageField.fill(message);
        logger.success('Filled message field in Easy Apply form');
      }

      logger.warn('Pausing for manual review. Press Ctrl+C when done.');
      await page.waitForTimeout(60000);
    } else {
      logger.warn('Easy Apply button not found. Manual intervention required.');
    }
  } catch (error) {
    logger.error(`Failed to send LinkedIn DM: ${(error as Error).message}`);
    throw error;
  } finally {
    await browser.close();
  }
}

export async function fillApplicationForm(
  job: Job,
  profile: Profile,
  message: string,
  dryRun: boolean = false
): Promise<void> {
  logger.info(`Filling application form for: ${job.title} at ${job.company}`);

  if (dryRun) {
    logger.info('=== DRY RUN: Form Fill Preview ===');
    console.log(`Job: ${job.title} at ${job.company}`);
    console.log(`URL: ${job.job_url}`);
    console.log(`Name: ${profile.name}`);
    console.log(`Email: ${profile.email}`);
    console.log(`Phone: ${profile.phone || 'N/A'}`);
    console.log(`Message:\n${message}`);
    console.log('===================================\n');
    return;
  }

  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  try {
    await page.goto(job.job_url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    const nameField = page.locator('input[name*="name" i], input[id*="name" i]').first();
    if (await nameField.isVisible({ timeout: 3000 })) {
      await nameField.fill(profile.name);
      logger.info('Filled name field');
    }

    const emailField = page.locator('input[type="email"], input[name*="email" i]').first();
    if (await emailField.isVisible({ timeout: 3000 })) {
      await emailField.fill(profile.email);
      logger.info('Filled email field');
    }

    if (profile.phone) {
      const phoneField = page.locator('input[name*="phone" i], input[type="tel"]').first();
      if (await phoneField.isVisible({ timeout: 3000 })) {
        await phoneField.fill(profile.phone);
        logger.info('Filled phone field');
      }
    }

    const messageField = page.locator('textarea[name*="message" i], textarea[name*="cover" i]').first();
    if (await messageField.isVisible({ timeout: 3000 })) {
      await messageField.fill(message);
      logger.info('Filled message/cover letter field');
    }

    await page.screenshot({ path: join(projectRoot, 'data', `form-${Date.now()}.png`), fullPage: true });
    logger.success('Screenshot saved');

    logger.warn('Pausing for manual review and submission. Press Ctrl+C when done.');
    await page.waitForTimeout(60000);
  } catch (error) {
    logger.error(`Failed to fill form: ${(error as Error).message}`);
    throw error;
  } finally {
    await browser.close();
  }
}

export async function saveLinkedInAuth(): Promise<void> {
  logger.info('Opening browser for LinkedIn login...');
  
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    await page.goto('https://www.linkedin.com/login');
    
    logger.info('Please log in to LinkedIn manually...');
    logger.info('Waiting for navigation to LinkedIn home page...');
    
    await page.waitForURL('**/feed/**', { timeout: 300000 });
    
    await context.storageState({ path: authStatePath });
    logger.success(`LinkedIn auth saved to: ${authStatePath}`);
  } catch (error) {
    logger.error(`Failed to save LinkedIn auth: ${(error as Error).message}`);
    throw error;
  } finally {
    await browser.close();
  }
}
