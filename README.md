# Job Auto-Apply Agent

AI-powered CLI tool that automatically applies to jobs using your resume or LinkedIn profile.

## Features

- 📄 Parse resume PDFs or scrape LinkedIn profiles
- 🔍 Scrape job listings from any job board
- 🤖 Generate personalized application messages with Claude AI
- 📧 Send applications via Gmail
- 💼 Send LinkedIn DMs and fill application forms
- 📊 Track all applications in SQLite database

## Setup

1. Install dependencies:
```bash
npm install
```

2. Copy `.env.example` to `.env` and fill in your credentials:
```bash
cp .env.example .env
```

3. Install Playwright browsers:
```bash
npx playwright install chromium
```

## Usage

### First-time login (save LinkedIn session):
```bash
npm run login -- --platform linkedin
```

### Dry run (recommended first):
```bash
npm run apply -- \
  --resume ./resume.pdf \
  --board "https://www.linkedin.com/jobs/search/?keywords=product+manager" \
  --dry-run
```

### Live run with LinkedIn profile:
```bash
npm run apply -- \
  --linkedin https://linkedin.com/in/yourprofile \
  --board "https://wellfound.com/jobs" \
  --max-applications 10
```

### Check application status:
```bash
npm run status
```

## Gmail OAuth2 Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project
3. Enable Gmail API
4. Create OAuth2 credentials
5. Add your email to test users
6. Use the OAuth2 playground to get refresh token

## Environment Variables

- `ANTHROPIC_API_KEY`: Your Anthropic API key
- `GMAIL_CLIENT_ID`: Gmail OAuth2 client ID
- `GMAIL_CLIENT_SECRET`: Gmail OAuth2 client secret
- `GMAIL_REFRESH_TOKEN`: Gmail OAuth2 refresh token
- `SENDER_EMAIL`: Your Gmail address
- `MAX_APPLICATIONS_PER_RUN`: Max applications per run (default: 10)
- `DRY_RUN`: Set to `true` to preview without sending (default: true)
- `HEADLESS`: Set to `true` for headless browser (default: false)

## Safety Features

- Always runs in dry-run mode by default
- Checks for duplicate applications
- Rate limiting (max 20 emails/hour)
- Random delays between requests
- CAPTCHA detection and pause
- Exponential backoff for API calls

## License

MIT
