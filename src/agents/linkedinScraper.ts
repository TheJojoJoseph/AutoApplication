import { chromium } from 'playwright';
import { logger } from '../utils/logger.js';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { existsSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = join(__dirname, '../..');
const authStatePath = join(projectRoot, 'data', 'linkedin_auth.json');

export async function scrapeLinkedInProfile(profileUrl: string): Promise<string> {
  logger.info(`Scraping LinkedIn profile: ${profileUrl}`);

  if (!existsSync(authStatePath)) {
    throw new Error('LinkedIn auth not found. Run: npm run login -- --platform linkedin');
  }

  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({ storageState: authStatePath });
  const page = await context.newPage();

  try {
    await page.goto(profileUrl, { waitUntil: 'networkidle', timeout: 60000 });
    await page.waitForTimeout(2000);

    const profileData = await page.evaluate(() => {
      const getText = (selector: string): string => {
        const el = document.querySelector(selector);
        return el?.textContent?.trim() || '';
      };

      const name = getText('h1.text-heading-xlarge') || getText('.pv-text-details__left-panel h1');
      const headline = getText('.text-body-medium.break-words') || getText('.pv-text-details__left-panel .text-body-medium');
      
      const aboutSection = document.querySelector('#about')?.parentElement?.parentElement;
      const about = aboutSection?.querySelector('.inline-show-more-text')?.textContent?.trim() || '';

      const experienceSection = document.querySelector('#experience')?.parentElement?.parentElement;
      const experienceItems = experienceSection?.querySelectorAll('li.artdeco-list__item') || [];
      const experience: string[] = [];
      experienceItems.forEach(item => {
        const title = item.querySelector('.mr1.t-bold span[aria-hidden="true"]')?.textContent?.trim();
        const company = item.querySelector('.t-14.t-normal span[aria-hidden="true"]')?.textContent?.trim();
        const duration = item.querySelector('.t-14.t-normal.t-black--light span[aria-hidden="true"]')?.textContent?.trim();
        if (title) {
          experience.push(`${title} at ${company || 'Unknown'} (${duration || 'N/A'})`);
        }
      });

      const skillsSection = document.querySelector('#skills')?.parentElement?.parentElement;
      const skillItems = skillsSection?.querySelectorAll('.pvs-list__item--line-separated') || [];
      const skills: string[] = [];
      skillItems.forEach(item => {
        const skill = item.querySelector('.mr1.hoverable-link-text span[aria-hidden="true"]')?.textContent?.trim();
        if (skill) skills.push(skill);
      });

      return {
        name,
        headline,
        about,
        experience: experience.join('\n'),
        skills: skills.join(', '),
      };
    });

    const profileText = `
Name: ${profileData.name}
Headline: ${profileData.headline}

About:
${profileData.about}

Experience:
${profileData.experience}

Skills:
${profileData.skills}
    `.trim();

    logger.success('LinkedIn profile scraped successfully');
    return profileText;
  } catch (error) {
    logger.error(`Failed to scrape LinkedIn profile: ${(error as Error).message}`);
    throw error;
  } finally {
    await browser.close();
  }
}
