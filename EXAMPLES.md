# Usage Examples

## Example 1: Basic Resume-Based Application

```bash
# First, test with dry run
npm run apply -- \
  --resume ./my-resume.pdf \
  --board "https://www.linkedin.com/jobs/search/?keywords=product+manager&location=San+Francisco" \
  --dry-run

# Review the output, then run for real
npm run apply -- \
  --resume ./my-resume.pdf \
  --board "https://www.linkedin.com/jobs/search/?keywords=product+manager&location=San+Francisco" \
  --max-applications 5
```

## Example 2: LinkedIn Profile-Based Application

```bash
# First, save your LinkedIn auth
npm run login -- --platform linkedin

# Then apply using your LinkedIn profile
npm run apply -- \
  --linkedin https://linkedin.com/in/johndoe \
  --board "https://wellfound.com/role/r/software-engineer" \
  --max-applications 10
```

## Example 3: Target Specific Company

```bash
npm run apply -- \
  --resume ./resume.pdf \
  --board "https://careers.google.com/jobs/results/" \
  --max-applications 3 \
  --dry-run
```

## Example 4: Multiple Job Boards (Run Separately)

```bash
# LinkedIn
npm run apply -- --resume ./resume.pdf \
  --board "https://www.linkedin.com/jobs/search/?keywords=data+scientist" \
  --max-applications 5

# Wellfound
npm run apply -- --resume ./resume.pdf \
  --board "https://wellfound.com/role/r/data-scientist" \
  --max-applications 5

# Indeed
npm run apply -- --resume ./resume.pdf \
  --board "https://www.indeed.com/jobs?q=data+scientist" \
  --max-applications 5
```

## Example 5: Check Application Status

```bash
# View all applications
npm run status

# View recent 50 applications
npm run status -- --limit 50
```

## Example 6: Environment Variable Override

```bash
# Override dry run setting
DRY_RUN=false npm run apply -- \
  --resume ./resume.pdf \
  --board "https://jobs.example.com"

# Override max applications
MAX_APPLICATIONS_PER_RUN=20 npm run apply -- \
  --resume ./resume.pdf \
  --board "https://jobs.example.com"
```

## Example 7: Headless Mode (Faster)

```bash
# Set headless mode in .env
HEADLESS=true

# Or override via environment
HEADLESS=true npm run apply -- \
  --resume ./resume.pdf \
  --board "https://jobs.example.com"
```

## Example Output

### Dry Run Output
```
[INFO] Starting job application process (dry-run: true)
[INFO] Parsing resume from: ./resume.pdf
[INFO] Extracted text length: 2453 characters
✅ Profile parsed successfully
✅ Profile saved to: /path/to/data/profile.json
[INFO] Scraping jobs from: https://www.linkedin.com/jobs/...
[INFO] Found 25 job cards on current page
✅ Added job: Senior Product Manager at TechCorp (fit: 0.85)
[INFO] Skipped job (low fit 0.45): Junior Developer at StartupXYZ
✅ Found 8 qualifying jobs. Saved to: /path/to/data/jobs.json

--- Processing: Senior Product Manager at TechCorp ---
[INFO] Generating message for: Senior Product Manager at TechCorp
✅ Generated message for Senior Product Manager
=== DRY RUN: Email Preview ===
To: hiring@techcorp.com
Subject: Product Manager with 5+ Years SaaS Experience
Body:
I noticed TechCorp is hiring a Senior Product Manager...
==============================

✅ Application previewed for: Senior Product Manager
✅ Application process complete! (DRY RUN)
[INFO] Run "npm run status" to view all applications
```

### Status Output
```
=== Application Statistics ===
PENDING: 12
SENT: 45
FAILED: 2

=== Recent Applications ===

[SENT] Senior Product Manager at TechCorp
  URL: https://techcorp.com/jobs/123
  Method: email
  Created: 2026-03-30 10:30:00
  Sent: 2026-03-30 10:30:15

[SENT] Product Lead at StartupABC
  URL: https://startupab c.com/careers/456
  Method: linkedin_easy_apply
  Created: 2026-03-30 10:32:00
  Sent: 2026-03-30 10:32:45

Total applications: 59
```

## Tips for Best Results

### 1. Craft a Good Resume
- Clear, concise bullet points
- Quantifiable achievements
- Relevant keywords for your target roles
- Up-to-date contact information

### 2. Choose the Right Job Boards
- LinkedIn Jobs - Best support, most reliable
- Wellfound - Good for startups
- Company career pages - Direct applications
- Indeed - Large volume, varies by quality

### 3. Optimize Your Search
- Use specific keywords
- Filter by location if relevant
- Target roles that match your experience level
- Quality over quantity

### 4. Monitor and Iterate
- Check status regularly
- Review which applications get responses
- Adjust your profile/resume based on results
- Refine job board searches

### 5. Follow Up
- The tool tracks applications for you
- Follow up manually after 1-2 weeks
- Keep notes on responses
- Update your profile based on feedback

## Workflow Recommendation

```bash
# Day 1: Setup and test
npm install
npm run login -- --platform linkedin
npm run apply -- --resume ./resume.pdf --board "..." --dry-run

# Day 2-7: Apply to jobs (5-10 per day)
npm run apply -- --resume ./resume.pdf --board "..." --max-applications 5

# Weekly: Check status
npm run status

# Monthly: Update resume and profile
# Edit resume.pdf, then re-run to update profile.json
npm run apply -- --resume ./updated-resume.pdf --board "..." --dry-run
```
