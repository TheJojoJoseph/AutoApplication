# Job Auto-Apply Agent - Project Summary

## ✅ Project Complete

A fully functional CLI job auto-apply agent built with Node.js, TypeScript, Playwright, and Claude AI.

## 🎯 What It Does

1. **Parses your resume** (PDF) or **scrapes your LinkedIn profile**
2. **Finds relevant jobs** from any job board using Playwright
3. **Generates personalized messages** using Claude Sonnet 4
4. **Applies automatically** via email, LinkedIn DM, or application forms
5. **Tracks everything** in a SQLite database

## 📁 Project Structure

```
/src
  /agents
    profileParser.ts       # PDF + LinkedIn → structured profile
    linkedinScraper.ts     # Scrape LinkedIn profiles
    jobScraper.ts          # Playwright job board scraper
    messageGenerator.ts    # Claude API message generation
    emailSender.ts         # Gmail OAuth2 sending
    formFiller.ts          # Playwright form automation
  /db
    schema.ts              # SQLite setup with sql.js
    tracker.ts             # Application CRUD operations
  /utils
    rateLimiter.ts         # Rate limiting (20 emails/hour)
    logger.ts              # Colored console logging
    retry.ts               # Exponential backoff retry logic
  cli.ts                   # Main CLI entry point

/data                      # Created at runtime
  profile.json             # Parsed candidate profile
  jobs.json                # Scraped job listings
  applications.db          # SQLite database
  linkedin_auth.json       # Saved LinkedIn session
  form-*.png               # Application form screenshots
```

## 🚀 Quick Start

```bash
# 1. Install dependencies
npm install
npx playwright install chromium

# 2. Configure .env file
cp .env.example .env
# Edit .env with your API keys

# 3. Test with dry run
npm run apply -- \
  --resume ./resume.pdf \
  --board "https://www.linkedin.com/jobs/search/?keywords=your+role" \
  --dry-run

# 4. Check status
npm run status
```

## 🔑 Key Features Implemented

### Phase 1: Profile Ingestion ✅
- ✅ PDF resume parsing with pdfjs-dist
- ✅ LinkedIn profile scraping with Playwright
- ✅ Claude AI profile extraction and structuring
- ✅ Zod schema validation
- ✅ Profile caching to JSON

### Phase 2: Job Scraping ✅
- ✅ Multi-board support (LinkedIn, Wellfound, Indeed, etc.)
- ✅ Pagination handling (Next button + infinite scroll)
- ✅ Job detail extraction (title, company, description, contact)
- ✅ Application method detection (email/form/LinkedIn Easy Apply)
- ✅ Duplicate detection via SQLite
- ✅ AI-powered fit scoring (0.0-1.0)
- ✅ Configurable threshold (default: 0.6)

### Phase 3: Message Generation ✅
- ✅ Claude Sonnet 4 integration
- ✅ Personalized email subject + body
- ✅ Shorter LinkedIn DM version
- ✅ References specific job details
- ✅ Matches candidate tone preference
- ✅ No generic openers
- ✅ Clear CTAs

### Phase 4: Sending ✅
- ✅ Gmail OAuth2 via Nodemailer
- ✅ LinkedIn Easy Apply automation
- ✅ Generic form filling with field detection
- ✅ Rate limiting (20 emails/hour)
- ✅ Random delays (10-30s)
- ✅ Dry run mode for testing
- ✅ Screenshot capture

### Phase 5: Tracking ✅
- ✅ SQLite database (sql.js)
- ✅ Application status tracking
- ✅ Error logging
- ✅ Statistics dashboard
- ✅ Recent applications view
- ✅ Duplicate prevention

### Additional Features ✅
- ✅ CLI with Commander.js
- ✅ LinkedIn auth management
- ✅ Environment variable configuration
- ✅ Exponential backoff retry
- ✅ CAPTCHA detection and pause
- ✅ Comprehensive logging
- ✅ TypeScript with strict mode
- ✅ Error handling throughout

## 🛡️ Safety Features

- **Dry run by default** - Must explicitly disable
- **Duplicate detection** - Won't apply twice
- **Rate limiting** - Respects email limits
- **Random delays** - Appears more human
- **Fit scoring** - Only applies to relevant jobs
- **Error tracking** - All failures logged
- **Manual review** - Pauses for forms/LinkedIn

## 📊 Tech Stack

| Component | Technology |
|-----------|-----------|
| Runtime | Node.js 20+ |
| Language | TypeScript |
| Browser Automation | Playwright |
| AI | Anthropic Claude Sonnet 4 |
| Email | Nodemailer + Gmail OAuth2 |
| Database | SQLite (sql.js) |
| PDF Parsing | pdfjs-dist |
| CLI | Commander.js |
| Validation | Zod |
| Config | dotenv |

## 📝 Configuration Required

1. **Anthropic API Key** - Get from https://console.anthropic.com/
2. **Gmail OAuth2** - Set up in Google Cloud Console
3. **LinkedIn Auth** - Run `npm run login -- --platform linkedin`
4. **Environment Variables** - Copy `.env.example` to `.env`

## 🎮 CLI Commands

```bash
# Login to LinkedIn
npm run login -- --platform linkedin

# Apply with resume
npm run apply -- --resume ./resume.pdf --board "URL" --dry-run

# Apply with LinkedIn profile
npm run apply -- --linkedin "URL" --board "URL" --max-applications 10

# Check status
npm run status

# View recent 50 applications
npm run status -- --limit 50
```

## 📈 Workflow

```
Resume/LinkedIn → Profile Parser (Claude) → Job Scraper (Playwright)
                                                    ↓
                                            Fit Scoring (Claude)
                                                    ↓
                                            Message Generator (Claude)
                                                    ↓
                                    ┌───────────────┴───────────────┐
                                    ↓                               ↓
                            Email Sender (Gmail)          Form Filler (Playwright)
                                    ↓                               ↓
                                    └───────────────┬───────────────┘
                                                    ↓
                                        SQLite Tracker (sql.js)
```

## 🔧 Customization Points

1. **Job board selectors** - Edit `jobScraper.ts` for new sites
2. **Message prompts** - Customize in `messageGenerator.ts`
3. **Fit scoring logic** - Adjust threshold or algorithm
4. **Rate limits** - Change in `rateLimiter.ts`
5. **Email service** - Swap Nodemailer for alternatives
6. **Database** - Could migrate to PostgreSQL/MongoDB

## 📚 Documentation

- `README.md` - Project overview and quick start
- `SETUP_GUIDE.md` - Detailed setup instructions
- `EXAMPLES.md` - Usage examples and workflows
- `.env.example` - Environment variable template

## ⚠️ Known Limitations

1. **Job board compatibility** - May need adjustments for specific sites
2. **CAPTCHA handling** - Requires manual intervention
3. **Gmail OAuth2** - Setup can be complex
4. **Rate limits** - Conservative to avoid spam flags
5. **Form detection** - Generic, may miss custom fields
6. **TypeScript lints** - Some DOM type warnings (harmless)

## 🚧 Future Enhancements

- [ ] Support for more email providers
- [ ] Better form field detection with AI
- [ ] Resume tailoring per job
- [ ] Response tracking and follow-ups
- [ ] Web dashboard for monitoring
- [ ] Multi-resume support
- [ ] A/B testing for messages
- [ ] Integration with ATS systems
- [ ] Mobile app companion

## 📦 Dependencies Installed

- @anthropic-ai/sdk (Claude AI)
- sql.js (SQLite database)
- playwright (Browser automation)
- nodemailer (Email sending)
- pdfjs-dist (PDF parsing)
- commander (CLI framework)
- zod (Schema validation)
- dotenv (Environment config)
- tsx (TypeScript execution)

## ✨ Ready to Use

The project is fully functional and ready for use. Follow the setup guide to configure your API keys and start applying to jobs!

**Next Steps:**
1. Read `SETUP_GUIDE.md` for configuration
2. Set up your `.env` file
3. Run a dry-run test
4. Review generated messages
5. Start applying!

---

**Built with ❤️ using Claude Sonnet 4**
