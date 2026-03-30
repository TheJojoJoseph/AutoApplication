#!/usr/bin/env node
import { Command } from 'commander';
import dotenv from 'dotenv';
import { logger } from './utils/logger.js';
import { initDatabase } from './db/schema.js';
import { parsePdfResume, parseLinkedInProfile, Profile } from './agents/profileParser.js';
import { scrapeLinkedInProfile } from './agents/linkedinScraper.js';
import { scrapeJobs, Job } from './agents/jobScraper.js';
import { generateApplicationMessage } from './agents/messageGenerator.js';
import { sendEmail } from './agents/emailSender.js';
import { sendLinkedInDM, fillApplicationForm, saveLinkedInAuth } from './agents/formFiller.js';
import { createApplication, updateApplicationStatus, getAllApplications, getApplicationStats } from './db/tracker.js';
import { writeFileSync, existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = join(__dirname, '..');
const dataDir = join(projectRoot, 'data');

if (!existsSync(dataDir)) {
  mkdirSync(dataDir, { recursive: true });
}

const program = new Command();

program
  .name('job-auto-apply')
  .description('AI-powered job auto-apply agent')
  .version('1.0.0');

program
  .command('login')
  .description('Save authentication for a platform')
  .requiredOption('--platform <platform>', 'Platform to login (linkedin)')
  .action(async (options) => {
    try {
      if (options.platform === 'linkedin') {
        await saveLinkedInAuth();
      } else {
        logger.error(`Unknown platform: ${options.platform}`);
        process.exit(1);
      }
    } catch (error) {
      logger.error(`Login failed: ${(error as Error).message}`);
      process.exit(1);
    }
  });

program
  .command('apply')
  .description('Apply to jobs automatically')
  .option('--resume <path>', 'Path to resume PDF')
  .option('--linkedin <url>', 'LinkedIn profile URL')
  .requiredOption('--board <url>', 'Job board URL to scrape')
  .option('--max-applications <number>', 'Maximum applications to send', '10')
  .option('--dry-run', 'Preview without sending', false)
  .action(async (options) => {
    try {
      await initDatabase();

      const dryRun = options.dryRun || process.env.DRY_RUN === 'true';
      const maxApplications = parseInt(options.maxApplications || process.env.MAX_APPLICATIONS_PER_RUN || '10');
      const headless = process.env.HEADLESS === 'true';

      logger.info(`Starting job application process (dry-run: ${dryRun})`);

      let profile: Profile;

      if (options.resume) {
        logger.info(`Parsing resume from: ${options.resume}`);
        profile = await parsePdfResume(options.resume);
      } else if (options.linkedin) {
        logger.info(`Scraping LinkedIn profile: ${options.linkedin}`);
        const linkedinText = await scrapeLinkedInProfile(options.linkedin);
        profile = await parseLinkedInProfile(linkedinText);
      } else {
        logger.error('Must provide either --resume or --linkedin');
        process.exit(1);
      }

      const profilePath = join(dataDir, 'profile.json');
      writeFileSync(profilePath, JSON.stringify(profile, null, 2));
      logger.success(`Profile saved to: ${profilePath}`);

      logger.info(`Scraping jobs from: ${options.board}`);
      const jobs = await scrapeJobs(options.board, profile, maxApplications, headless);

      const jobsPath = join(dataDir, 'jobs.json');
      writeFileSync(jobsPath, JSON.stringify(jobs, null, 2));
      logger.success(`Found ${jobs.length} qualifying jobs. Saved to: ${jobsPath}`);

      if (jobs.length === 0) {
        logger.warn('No qualifying jobs found. Exiting.');
        return;
      }

      logger.info(`Generating messages and applying to ${jobs.length} jobs...`);

      for (const job of jobs) {
        try {
          logger.info(`\n--- Processing: ${job.title} at ${job.company} ---`);

          const message = await generateApplicationMessage(profile, job);

          const applicationId = await createApplication({
            job_title: job.title,
            company: job.company,
            job_url: job.job_url,
            method: job.application_method,
            email_subject: message.email_subject,
            email_body: message.email_body,
            personal_message: message.personal_message,
          });

          if (job.application_method === 'email' && job.contact_email) {
            await sendEmail({
              to: job.contact_email,
              subject: message.email_subject,
              body: message.email_body,
              dryRun,
            });
            await updateApplicationStatus(applicationId, dryRun ? 'pending' : 'sent');
          } else if (job.application_method === 'linkedin_easy_apply') {
            await sendLinkedInDM(job, message.personal_message, dryRun);
            await updateApplicationStatus(applicationId, dryRun ? 'pending' : 'sent');
          } else {
            await fillApplicationForm(job, profile, message.personal_message, dryRun);
            await updateApplicationStatus(applicationId, dryRun ? 'pending' : 'sent');
          }

          logger.success(`Application ${dryRun ? 'previewed' : 'sent'} for: ${job.title}`);
        } catch (error) {
          logger.error(`Failed to apply to ${job.title}: ${(error as Error).message}`);
        }
      }

      logger.success(`\n✅ Application process complete! ${dryRun ? '(DRY RUN)' : ''}`);
      logger.info('Run "npm run status" to view all applications');
    } catch (error) {
      logger.error(`Application process failed: ${(error as Error).message}`);
      process.exit(1);
    }
  });

program
  .command('status')
  .description('View application status')
  .option('--limit <number>', 'Number of recent applications to show', '20')
  .action(async (options) => {
    try {
      await initDatabase();

      const stats = await getApplicationStats();
      const applications = await getAllApplications();

      console.log('\n=== Application Statistics ===');
      stats.forEach(stat => {
        console.log(`${stat.status.toUpperCase()}: ${stat.count}`);
      });

      console.log('\n=== Recent Applications ===');
      const limit = parseInt(options.limit);
      const recent = applications.slice(0, limit);

      recent.forEach(app => {
        console.log(`\n[${app.status.toUpperCase()}] ${app.job_title} at ${app.company}`);
        console.log(`  URL: ${app.job_url}`);
        console.log(`  Method: ${app.method}`);
        console.log(`  Created: ${app.created_at}`);
        if (app.sent_at) console.log(`  Sent: ${app.sent_at}`);
        if (app.error) console.log(`  Error: ${app.error}`);
      });

      console.log(`\nTotal applications: ${applications.length}`);
    } catch (error) {
      logger.error(`Failed to get status: ${(error as Error).message}`);
      process.exit(1);
    }
  });

program.parse();
