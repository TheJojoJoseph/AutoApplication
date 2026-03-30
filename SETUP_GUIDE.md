# Setup Guide

## Prerequisites

- Node.js 20+ installed
- Gmail account with OAuth2 credentials
- Anthropic API key
- LinkedIn account (for LinkedIn features)

## Step 1: Install Dependencies

```bash
npm install
npx playwright install chromium
```

## Step 2: Configure Environment Variables

1. Copy the example environment file:
```bash
cp .env.example .env
```

2. Fill in your credentials in `.env`:

### Anthropic API Key
Get your API key from: https://console.anthropic.com/

```
ANTHROPIC_API_KEY=sk-ant-...
```

### Gmail OAuth2 Setup

#### Option A: Quick Setup (Recommended for Testing)
1. Go to https://console.cloud.google.com/
2. Create a new project or select existing
3. Enable Gmail API
4. Go to "Credentials" → "Create Credentials" → "OAuth 2.0 Client ID"
5. Application type: "Desktop app"
6. Download the JSON file
7. Use the OAuth2 Playground to get tokens:
   - Go to https://developers.google.com/oauthplayground/
   - Click settings icon (top right)
   - Check "Use your own OAuth credentials"
   - Enter your Client ID and Client Secret
   - Select "Gmail API v1" → "https://mail.google.com/"
   - Click "Authorize APIs"
   - Exchange authorization code for tokens
   - Copy the refresh token

```
GMAIL_CLIENT_ID=your_client_id.apps.googleusercontent.com
GMAIL_CLIENT_SECRET=your_client_secret
GMAIL_REFRESH_TOKEN=your_refresh_token
SENDER_EMAIL=your_email@gmail.com
```

#### Option B: Alternative Email Methods
If Gmail OAuth2 is too complex, you can:
- Use Gmail App Passwords (less secure but simpler)
- Modify `emailSender.ts` to use a different email service
- Use a service like SendGrid or Mailgun

### Other Settings

```
MAX_APPLICATIONS_PER_RUN=10
DRY_RUN=true
HEADLESS=false
```

## Step 3: Save LinkedIn Authentication (Optional)

If you plan to use LinkedIn features:

```bash
npm run login -- --platform linkedin
```

This will:
1. Open a browser window
2. Wait for you to log in to LinkedIn
3. Save your session cookies to `data/linkedin_auth.json`

## Step 4: Test with Dry Run

Always test first with dry run mode:

```bash
npm run apply -- \
  --resume ./path/to/your/resume.pdf \
  --board "https://www.linkedin.com/jobs/search/?keywords=software+engineer" \
  --dry-run
```

This will:
- Parse your resume
- Scrape job listings
- Generate personalized messages
- **NOT send anything** (just preview)

## Step 5: Review Generated Messages

Check the console output to see:
- Which jobs were found
- Fit scores for each job
- Generated email subjects and bodies
- Personal messages for LinkedIn

## Step 6: Run Live (When Ready)

Remove the `--dry-run` flag:

```bash
npm run apply -- \
  --resume ./path/to/your/resume.pdf \
  --board "https://www.linkedin.com/jobs/search/?keywords=software+engineer" \
  --max-applications 5
```

## Step 7: Monitor Applications

Check your application status:

```bash
npm run status
```

This shows:
- Total applications by status (pending/sent/failed)
- Recent applications with details
- Any errors that occurred

## Troubleshooting

### "LinkedIn auth not found"
Run: `npm run login -- --platform linkedin`

### "Anthropic API key not set"
Check your `.env` file has `ANTHROPIC_API_KEY=...`

### Gmail authentication errors
- Verify your OAuth2 credentials are correct
- Make sure the refresh token hasn't expired
- Check that Gmail API is enabled in Google Cloud Console

### No jobs found
- Try a different job board URL
- Check if the site requires authentication
- The scraper may need adjustment for specific job boards

### CAPTCHA detected
- The tool will pause and alert you
- Solve the CAPTCHA manually
- The tool will continue after

## Best Practices

1. **Always start with dry-run mode**
2. **Limit applications per run** (5-10 recommended)
3. **Review generated messages** before sending
4. **Respect rate limits** (max 20 emails/hour by default)
5. **Keep your resume updated** in the profile.json
6. **Monitor the status** regularly
7. **Don't spam** - quality over quantity

## Advanced Usage

### Use LinkedIn Profile Instead of Resume

```bash
npm run apply -- \
  --linkedin https://linkedin.com/in/yourprofile \
  --board "https://wellfound.com/jobs" \
  --dry-run
```

### Target Specific Job Boards

The scraper works with most job boards, but may need adjustments for:
- LinkedIn Jobs (best support)
- Wellfound (AngelList)
- Indeed
- Company career pages

### Customize Message Tone

Edit your profile.json and change `preferred_tone`:
- `professional` - Formal, traditional
- `casual` - Friendly, conversational
- `technical` - Focus on technical skills

## Data Storage

All data is stored in the `data/` directory:
- `profile.json` - Your parsed profile
- `jobs.json` - Scraped job listings
- `applications.db` - SQLite database of applications
- `linkedin_auth.json` - LinkedIn session cookies
- `form-*.png` - Screenshots of application forms

## Safety Features

✅ Duplicate detection - Won't apply twice to the same job
✅ Rate limiting - Max 20 emails/hour
✅ Random delays - 10-30s between sends
✅ Dry run mode - Preview before sending
✅ Error tracking - All failures logged
✅ Fit scoring - Only applies to relevant jobs (>0.6 score)

## Support

If you encounter issues:
1. Check the console output for error messages
2. Review the `.env` file configuration
3. Verify all API keys and credentials
4. Check the `data/` directory for generated files
5. Run with `--dry-run` to debug without sending
