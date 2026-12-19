# Social Calendar v2 — Updated Module Spec

Dec 19, 2026 · @Mashal Huraira

Revised social media content calendar with website scraping, parasite SEO optimization, humanized content generation, branded banner prompts, and simplified 4-column CSV export.

## Architecture — What Changed from v1

The v1 spec treated social posts like blog articles — bulk content generation with content pillars. v2 is a **parasite SEO engine** that generates Google-indexable social media posts tied to actual website pages and keywords.

**Removed from v1:**

- Content Pillars (ContentPillar model, pillars CRUD, pillars tab)
- Separate humanizer step (now runs during generation)
- 10-column CSV export

**New in v2:**

- Website scraper via sitemap.xml — extracts all pages, pulls keywords from meta titles, H1, H2, H3
- Combined keyword list (auto-extracted + manual input) with add/remove UI
- Parasite SEO optimization — first 60-70 chars structured as indexable meta title, primary keyword in first sentence
- Humanizer runs inline during content generation (not a post-processing step)
- Branded banner design prompt per post — 1:1 (1080×1080), AI image generation ready, with headline, phone CTA, brand colors, logo placement
- Simplified 4-column CSV: Date/Time | Post Content | Image Name | Prompt
- Posts-per-week options: 3, 5, daily, or custom number
- Post format: Headline → Overview → Why Choose Us (bullets) → Contact Info → Hashtags
- 3-5 emojis per post, varied and relevant

**End-to-end flow:**

1. Select client → system reads client profile (company name, category, services, areas, phone, website, brand colors)
2. Enter website URL → scraper fetches sitemap.xml, extracts all page URLs, pulls keywords from meta title + H1 + H2 + H3
3. Review keyword list → remove irrelevant ones, add extras manually
4. Set duration (months) + posts per week (3/5/daily/custom) + language (EN or AR)
5. Generate → Gemini creates each post with parasite SEO structure, runs humanizer on each caption during generation
6. Review/edit individual posts → approve → export CSV

## Database Schema

ContentPillar model is removed. Two models remain: SocialCalendar and SocialPost.

```
model SocialCalendar {
  id             String   @id @default(cuid())
  clientId       String
  client         Client   @relation(fields: [clientId], references: [id], onDelete: Cascade)
  language       String   @default("en") // "en" or "ar"
  months         Int
  postsPerWeek   Int      @default(3)
  startDate      DateTime
  endDate        DateTime
  keywords       String   // JSON array of keywords used
  websiteUrl     String?  // the URL that was scraped
  status         String   @default("draft") // draft | reviewing | approved | exported
  postingDays    String   @default("[0,2,4]") // JSON array of weekday indices (0=Sun)
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt
  posts          SocialPost[]
}

model SocialPost {
  id               String   @id @default(cuid())
  calendarId       String
  calendar         SocialCalendar @relation(fields: [calendarId], references: [id], onDelete: Cascade)
  clientId         String
  client           Client   @relation(fields: [clientId], references: [id], onDelete: Cascade)
  postNumber       Int      // sequential number (1, 2, 3...) for image naming
  postDate         DateTime
  postTime         String   // e.g. "10:00"
  platform         String   @default("both") // facebook | instagram | both
  language         String   @default("en")
  headline         String   // 60-70 chars, SEO+CTR optimized
  overview         String   // short description about the service
  whyChooseUs      String   // bullet points as JSON array
  contactInfo      String   // formatted contact block
  hashtags         String   // space-separated hashtags
  fullCaption      String   // the complete formatted post content (copy-paste ready)
  primaryKeyword   String
  pageUrl          String?  // the matched website page URL
  bannerPrompt     String   // AI image generation prompt for 1:1 banner
  imageName        String   // e.g. "1_villa-movers-in-dubai.png"
  status           String   @default("draft") // draft | approved | exported
  isEdited         Boolean  @default(false)
  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt
}
```

Add to Client model:

```
socialCalendars SocialCalendar[]
socialPosts     SocialPost[]
```

Note: `fullCaption` stores the complete post content with proper line breaks — headline + overview + why choose us + contact + hashtags — exactly as it appears in the CSV export. The humanizer runs on this field during generation.

## Website Scraper

A server-side scraper that extracts pages and keywords from a client’s website via sitemap.xml. Data is not persisted — it’s fetched fresh each time during the generation wizard.

**File:** `lib/scrapers/website-scraper.ts`

**Flow:**

1. User enters website URL (e.g. `https://example.ae`)
2. System fetches `{url}/sitemap.xml`
3. Parses all `<loc>` URLs from the sitemap
4. For each page URL, fetches the HTML and extracts:
   - `<title>` tag content (meta title)
   - All `<h1>` headings
   - All `<h2>` headings
   - All `<h3>` headings
5. From these, extracts keyword phrases (the meaningful text, stripped of brand name and separators like `|` or `-`)
6. Returns: `{ pages: PageInfo[], keywords: string[] }`

**PageInfo type:**

```
interface ScrapedPage {
  url: string
  metaTitle: string
  h1: string[]
  h2: string[]
  h3: string[]
}

interface ScrapeResult {
  pages: ScrapedPage[]
  keywords: string[]  // deduplicated, cleaned
}
```

**Keyword extraction logic:**

- From meta titles: split on `|`, `-`, `–` separators, take the first segment (usually the primary keyword), strip the company name
- From H1/H2/H3: take the full heading text if it’s 2-6 words (service-focused headings), skip generic ones like “About Us”, “Contact”, “Home”
- Deduplicate and sort alphabetically
- Example output for a movers site: `["Villa Movers in Dubai", "Apartment Movers Dubai", "Office Movers in Sharjah", "Furniture Storage Dubai", ...]`

**API Route:** `POST /api/social/scrape`

- Body: `{ url: string }`
- Returns: `ScrapeResult`
- Uses `fetch()` with a reasonable User-Agent header
- Timeout: 30 seconds total, 5 seconds per page
- Max pages: 100 (skip beyond this)

**Error handling:**

- No sitemap.xml found → return error message, let user enter keywords manually
- Individual page fetch fails → skip that page, continue with others
- Site unreachable → return error, user enters keywords manually

## Gemini Prompt Engineering

Store in `lib/generators/social-posts.ts`. Two prompts: one for post content generation, one for banner design.

### System Prompt

```
You are an expert Social Media & Parasite SEO strategist working on websites for {{companyCategory}} companies in the UAE.

Your expertise:
- Creating Facebook and Instagram posts that get indexed by Google and appear in search results for targeted keywords (parasite SEO)
- Writing scroll-stopping hooks that earn the first 3 seconds of attention
- Structuring captions for maximum engagement and search visibility
- UAE market: Sunday-Thursday work week, Gulf Standard Time, local events and holidays

Core SEO rules you follow:
1. The first 60-70 characters of every post ARE the meta title Google will pull — optimize them as you would a page title tag
2. Primary keyword appears in the first sentence of every post, naturally
3. Location keywords (emirate + sub-area) are woven into the overview
4. Each post targets ONE primary keyword — no keyword stuffing
5. Semantic variants (LSI terms) appear in the overview and why-choose-us sections

Hook writing rules (from hook-generator skill):
- Use proven structures: curiosity gap, contrarian, specific result, direct callout, mistake, stat/fact
- Concrete beats clever; numbers beat adjectives
- The headline must create curiosity, tension or recognition in the first 5 words
- No fake urgency, no "STOP scrolling", no clickbait that the content doesn't deliver on

Caption writing rules (from caption-writer skill):
- First line must work hard — only ~125 chars show before "...more" on Instagram
- Short paragraphs with line breaks; white space helps mobile reading
- One idea per post — no padding sentences
- CTA matches the goal: WhatsApp call, phone call, or website visit
- Read each caption as a skeptical scroller — cut anything that doesn't earn its place

SEO writing rules (from seo-writing skill):
- Include primary keyword in headline + first 100 words
- Use semantic variants per section
- Readability below grade 9
- Conversion hooks: CTA in the contact section with phone number

Emoji rules: Use 3-5 unique, relevant emojis per post. Place them at natural section transitions. Never overuse. Vary across posts.
```

### Generation Prompt Template

```
Generate {{totalPosts}} social media posts for the following company:

Company: {{companyName}}
Category: {{companyCategory}} (e.g., Moving Company, Used Furniture, Pickup Truck Rental)
Services: {{services}}
Areas Served: {{areasServed}}
Phone: {{phone}}
Website: {{websiteUrl}}
Brand Colors: {{primaryColor}}, {{secondaryColor}}
Language: {{language}} (generate ALL content in this language only)

Website Pages:
{{#each pages}}
- {{this.url}} | Title: {{this.metaTitle}}
{{/each}}

Keywords to target (one per post, distribute evenly):
{{#each keywords}}
- {{this}}
{{/each}}

Schedule: {{postsPerWeek}} posts per week for {{months}} months
Start date: {{startDate}}
Posting times: 10:00, 13:00, 18:00 GST (rotate across posts)

UAE Events in this date range (weave into posts when dates overlap):
- UAE National Day: December 2
- Ramadan: check current year dates
- Eid Al Fitr: after Ramadan
- Eid Al Adha: check current year dates
- Islamic New Year: check current year dates
- Dubai Shopping Festival: December-January
- Back to School: August-September
- Summer peak moving season: June-August
- Year-end moving rush: November-December

For EACH post, generate this exact JSON structure:
{
  "postNumber": 1,
  "postDate": "2027-01-05",
  "postTime": "10:00",
  "primaryKeyword": "Villa Movers in Dubai",
  "pageUrl": "https://example.ae/villa-movers-dubai" or null,
  "headline": "Professional Villa Movers in Dubai — Safe & Affordable" (60-70 chars, SEO+CTR optimized, primary keyword included),
  "overview": "Short description about the service, 2-3 sentences, location keywords woven in, readable and engaging",
  "whyChooseUs": [
    "✅ Trained team for large villa furniture",
    "✅ Free doorstep quotation",
    "✅ Packing materials included",
    "✅ Same-day service across Dubai"
  ],
  "contactInfo": "📞 Call / WhatsApp: {{phone}}\n🌐 {{matchedPageUrl or websiteUrl}}",
  "hashtags": "#VillaMoversDubai #MoversAndPackersDubai #DubaiMovers #FurnitureMovingDubai #VillaRelocationUAE",
  "fullCaption": "(the COMPLETE post content formatted with line breaks — headline, blank line, overview, blank line, Why Choose Us for [keyword]:, bullets, blank line, contact, blank line, hashtags — this is the copy-paste-ready version)",
  "bannerPrompt": "(detailed AI image generation prompt — see banner prompt section below)",
  "imageName": "1_villa-movers-in-dubai.png"
}

STRICT RULES:
1. Each post targets a DIFFERENT primary keyword from the list — distribute evenly, never repeat
2. The headline IS the first line of fullCaption — Google indexes the first 60-70 characters as meta title
3. The fullCaption must be formatted exactly: Headline\n\nOverview\n\nWhy Choose Us for [Service/Keyword]:\n✅ Point 1\n✅ Point 2\n✅ Point 3\n✅ Point 4\n\n📞 Call / WhatsApp: {{phone}}\n🌐 {{url}}\n\n#hashtag1 #hashtag2 #hashtag3 #hashtag4 #hashtag5
4. NO section labels like "Heading:", "Overview:", "Hashtags:" in the fullCaption — just the content directly
5. Why Choose Us section: 3-5 bullet points with ✅ prefix, specific to THAT service/keyword
6. Hashtags: exactly 5 per post — 1 branded + 2 local/geo + 2 niche service
7. Contact section uses the EXACT phone number and website URL provided
8. If a keyword matches a website page, use that page's URL in contact; otherwise use homepage
9. pageUrl: match the keyword to the closest website page URL; null if no match
10. 3-5 emojis in the overview and transitions — varied, relevant, never excessive
11. imageName format: {postNumber}_{keyword-slug}.png (e.g., 1_villa-movers-in-dubai.png)
12. For Arabic (language="ar"): headline, overview, why choose us, and hashtags ALL in Arabic; contact format stays the same with Arabic labels
13. Each post must be humanized — write as a real marketer would, not AI-generated sounding. Vary sentence structures, use conversational tone, avoid template patterns.
14. Vary CTAs across posts: some emphasize WhatsApp, some phone call, some website visit
15. For UAE event dates: create themed posts (e.g., "Eid Moving Deals", "National Day Relocation Offers")

Return a JSON array of all posts.
```

### Banner Design Prompt Template

Generated per post and stored in `bannerPrompt` field:

```
Design a professional social media banner (1080x1080 pixels, 1:1 ratio) for a {{companyCategory}} company.

Banner content:
- Main headline: "{{headline}}" (large, prominent, centered or top-third)
- CTA: "📞 {{phone}}" (visible but not dominant, bottom area)
- 2-3 short USP words from why-choose-us: "{{shortUSPs}}" (small text, supporting the headline)
- Company logo placeholder in {{logoPosition}} (top-right corner or bottom-left, whichever balances the layout)

Design requirements:
- Primary brand color: {{primaryColor}}
- Secondary/accent color: {{secondaryColor}}
- Background: clean, professional gradient or solid using brand colors
- Typography: bold sans-serif for headline, regular weight for supporting text
- Include a subtle relevant visual element (e.g., moving truck silhouette, furniture icon, keys icon) — NOT a full photo, just a minimal graphic element
- The headline must be fully readable at mobile feed size
- Professional, clean, minimal design — not cluttered
- NO stock photos of people
- The design should look like a branded service company post, not a generic template

Style: Modern, professional UAE service company aesthetic. Think clean lines, good typography hierarchy, branded colors.
```

### Humanizer Integration

The humanizer runs DURING generation, not after. The Gemini prompt already instructs humanized writing, plus the system applies the humanizer skill’s rules:

- Avoid AI tells: not-X-but-Y contrasts, staged openers, forced triads, excessive dashes, inflated claims, sales language, stock AI words, bold labels, filler
- Vary sentence structures across posts
- Use conversational phrasing a real marketer would use
- Each post should feel distinct, not templated

Additionally, after Gemini returns the posts, the system runs each `fullCaption` through the existing `/api/humanizer/process` endpoint to catch any remaining AI patterns. The humanized result replaces `fullCaption` directly (no separate `humanizedCaption` field).

## Post Content Format

Every post follows this exact structure. No labels like “Heading:”, “Overview:” appear in the output — just the content directly.

**Example post (English, Moving Company):**

```
Professional Villa Movers in Dubai — Safe & Affordable Relocation

Relocating your villa in Dubai? Our trained crew handles everything from bulky wardrobes to fragile chandeliers, covering areas like JBR, Palm Jumeirah, and Arabian Ranches 🚚 We bring packing materials, disassemble furniture on-site, and deliver same-day across the emirate.

Why Choose Us for Villa Moving in Dubai:
✅ Fully trained team for large villa furniture
✅ Free doorstep quotation — no hidden charges
✅ Premium packing materials included
✅ Same-day villa relocation across Dubai

📞 Call / WhatsApp: +971 50 123 4567
🌐 https://example.ae/villa-movers-dubai

#VillaMoversDubai #DubaiMovers #MoversAndPackersDubai #VillaRelocationUAE #FurnitureMovingDubai
```

**Rules:**

- Line 1 (Headline): 60-70 characters, primary keyword included, SEO+CTR optimized. This IS the meta title Google will index.
- Blank line after headline.
- Overview: 2-3 conversational sentences. Primary keyword in first sentence. Location keywords (emirate + sub-areas) woven in. 1-2 emojis.
- Blank line, then “Why Choose Us for \[keyword/service\]:”
- 3-5 bullet points with ✅ prefix. Each point specific to that service. No generic filler.
- Blank line, then contact block: phone with 📞 emoji, website with 🌐 emoji.
- Blank line, then exactly 5 hashtags: 1 branded (company-specific) + 2 local/geo + 2 niche service.
- Total emojis in post: 3-5 (the ✅ bullets don’t count toward this).

**Example post (Arabic, Moving Company):**

```
نقل أثاث فلل في دبي — آمن وبأسعار معقولة

هل تخطط لنقل فيلتك في دبي؟ فريقنا المدرب يتولى كل شيء من الخزائن الكبيرة إلى الثريات الدقيقة، ونغطي مناطق مثل جي بي آر ونخلة جميرا والمرابع العربية 🚚

لماذا تختارنا لنقل الفلل في دبي:
✅ فريق مدرب على نقل أثاث الفلل الكبيرة
✅ عرض سعر مجاني عند بابك
✅ مواد تغليف ممتازة مشمولة
✅ خدمة نقل في نفس اليوم في جميع أنحاء دبي

📞 اتصل / واتساب: +971 50 123 4567
🌐 https://example.ae/villa-movers-dubai

#نقل_اثاث_دبي #نقل_فلل_دبي #شركة_نقل_اثاث #نقل_اثاث_الامارات #نقل_عفش_دبي
```

Arabic posts wrap in `dir="rtl"` containers in the UI. Contact format stays the same with Arabic labels.

## API Routes

All routes under `app/api/social/`.

### POST `/api/social/scrape`

Scrapes a website’s sitemap.xml and extracts keywords from page meta titles, H1, H2, H3 tags.

**Request:**

```json
{ "url": "https://example.ae" }
```

**Response:**

```json
{
  "pages": [
    {
      "url": "https://example.ae/villa-movers-dubai",
      "metaTitle": "Villa Movers in Dubai | Example Movers",
      "h1": ["Villa Movers in Dubai"],
      "h2": ["Our Villa Moving Services", "Areas We Cover"],
      "h3": ["Packing Services", "Furniture Disassembly"]
    }
  ],
  "keywords": [
    "Villa Movers in Dubai",
    "Our Villa Moving Services",
    "Packing Services"
  ]
}
```

File: `app/api/social/scrape/route.ts`

---

### POST `/api/social/generate`

Generates all social posts for a calendar using Gemini. Runs the humanizer on each post’s `fullCaption` after generation.

**Request:**

```json
{
  "clientId": "cuid_abc123",
  "keywords": ["Villa Movers in Dubai", "Office Movers Dubai", ...],
  "websiteUrl": "https://example.ae",
  "pages": [{"url": "...", "metaTitle": "..."}],
  "months": 2,
  "postsPerWeek": 3,
  "startDate": "2027-01-05",
  "postingDays": [0, 2, 4],
  "language": "en"
}
```

**Flow:**

1. Calculate total posts: `months × 4 × postsPerWeek` (approximate, actual dates computed from startDate + postingDays)
2. Build the Gemini prompt using the system prompt + generation template from section s4
3. Call Gemini API with `gemini-2.5-pro` model
4. Parse JSON array response
5. For each post, run `fullCaption` through `/api/humanizer/process` (internal fetch)
6. Create `SocialCalendar` record in database
7. Create all `SocialPost` records linked to the calendar
8. Return the calendar ID and all posts

**Response:**

```json
{
  "calendarId": "cuid_cal_xyz",
  "totalPosts": 24,
  "posts": [ ...SocialPost objects... ]
}
```

File: `app/api/social/generate/route.ts`

**Important:** For large calendars (3+ months, daily posts), split Gemini calls into batches of \~30 posts per call to avoid token limits. Combine results before saving.

---

### GET `/api/social/calendars`

Lists all calendars for a client.

**Query:** `?clientId=cuid_abc123`

**Response:** Array of `SocialCalendar` objects with post count.

File: `app/api/social/calendars/route.ts`

---

### GET `/api/social/calendars/[id]`

Fetches a single calendar with all its posts.

**Response:** `SocialCalendar` object with nested `posts[]` array, ordered by `postDate` and `postNumber`.

File: `app/api/social/calendars/[id]/route.ts`

---

### PATCH `/api/social/posts/[id]`

Edits a single post. Sets `isEdited: true` on save.

**Request:** Partial `SocialPost` fields (any editable field).

**Response:** Updated `SocialPost` object.

File: `app/api/social/posts/[id]/route.ts`

---

### PATCH `/api/social/calendars/[id]/status`

Updates calendar status (draft → reviewing → approved → exported).

**Request:**

```json
{ "status": "approved" }
```

File: `app/api/social/calendars/[id]/status/route.ts`

---

### POST `/api/social/export`

Exports a calendar’s posts as CSV with 4 columns.

**Request:**

```json
{ "calendarId": "cuid_cal_xyz" }
```

**Response:** CSV file download with headers: `Date/Time`, `Post Content`, `Image Name`, `Prompt`

File: `app/api/social/export/route.ts`

---

### DELETE `/api/social/calendars/[id]`

Deletes a calendar and all its posts (cascade).

File: `app/api/social/calendars/[id]/route.ts`

## UI Layout

Sidebar entry: **Social Calendar** — placed between GBP Posts and Reviews.

Icon: `CalendarDays` from lucide-react.

Route: `/dashboard/social`

### Page Structure

The page has two views:

**1. Calendar List View** (`/dashboard/social`)

- Header: “Social Calendar” + “New Calendar” button
- Table/card list of existing calendars showing: client name, date range, total posts, status badge, language badge
- Click a calendar to open the detail view
- Delete button with confirmation dialog

**2. Calendar Detail View** (`/dashboard/social/[id]`)

- Header: client name + status badge + “Export CSV” button + “Back” link
- Status workflow buttons: Draft → Reviewing → Approved → Exported
- Post list as cards, each showing:
  - Post number and date/time
  - Headline (bold, first line)
  - Full caption (expandable/collapsible, with line breaks preserved)
  - Primary keyword badge
  - Image name
  - Banner prompt (expandable)
  - Edit button → opens inline edit mode or modal
  - `isEdited` indicator if the post was manually changed

### New Calendar Wizard

Triggered by “New Calendar” button. Multi-step wizard in a full-page layout (not a modal — it needs space).

**Step 1: Select Client**

- Dropdown of existing clients from database
- Shows client name, category, phone, website

**Step 2: Website Scraper**

- Input field for website URL (pre-filled from client’s website if available)
- “Scrape Keywords” button
- Loading state: “Scanning sitemap...” → “Extracting keywords from X pages...”
- Results: list of extracted keywords with checkboxes
- Each keyword has a remove (×) button
- “Add Keyword” input at the bottom to manually add more
- Select All / Deselect All toggle
- Skip button: “Enter keywords manually” (shows just the add input, no scraper)
- Display count: “X keywords selected”

**Step 3: Schedule Settings**

- Language: toggle between English / Arabic (two buttons, not a dropdown)
- Duration: 1 month / 2 months / 3 months / Custom (number input)
- Posts per week: 3 / 5 / Daily (7) / Custom (number input)
- Start date: date picker (defaults to next Sunday)
- Posting days: checkboxes for each day of the week (pre-selected based on posts-per-week: 3 = Sun/Tue/Thu, 5 = Sun-Thu, 7 = all)
- Summary line: “This will generate X posts from \[date\] to \[date\]”

**Step 4: Generate & Review**

- “Generate Content” button
- Progress: “Generating post X of Y...” with progress bar
- Once complete, shows all posts in a scrollable list
- Each post is a card with the full content preview
- Inline edit: click any post to edit headline, overview, why-choose-us, contact, hashtags, or banner prompt
- “Save Calendar” button at the bottom

### Design Notes

- Follow the existing dashboard design system: OKLCH teal primary, stone neutrals, 1px borders, 6px radius
- Arabic content in `dir="rtl"` containers
- All form inputs use shadcn/ui components (Input, Select, Button, Badge, Card)
- Responsive: wizard steps stack vertically on mobile
- Loading states use shadcn Skeleton components
- Toast notifications for save/delete/export actions

## CSV Export

File: `lib/exports/social-csv.ts`

### Format

4 columns, UTF-8 with BOM (for Arabic support in Excel).

| Column       | Source Field            | Example                                                                     |
| ------------ | ----------------------- | --------------------------------------------------------------------------- |
| Date/Time    | `postDate` + `postTime` | `2027-01-05 10:00`                                                          |
| Post Content | `fullCaption`           | The complete formatted post with line breaks preserved inside double quotes |
| Image Name   | `imageName`             | `1_villa-movers-in-dubai.png`                                               |
| Prompt       | `bannerPrompt`          | The full AI image generation prompt                                         |

### Rules

- **Encoding:** UTF-8 with BOM (`\uFEFF` prefix) so Excel opens Arabic text correctly
- **Quoting:** All fields wrapped in double quotes. Internal double quotes escaped as `""`
- **Line breaks in Post Content:** The `fullCaption` contains `\n` line breaks. These are preserved inside the quoted field — CSV spec allows newlines within double-quoted fields
- **Date format:** `YYYY-MM-DD HH:mm` (24-hour, GST implied)
- **Sort order:** Posts sorted by `postDate` ascending, then `postNumber`
- **File name:** `{clientName}-social-calendar-{startDate}-to-{endDate}.csv`
  - Example: `Al-Afnan-Movers-social-calendar-2027-01-05-to-2027-03-01.csv`

### Example CSV Output

```csv
"Date/Time","Post Content","Image Name","Prompt"
"2027-01-05 10:00","Professional Villa Movers in Dubai — Safe & Affordable Relocation

Relocating your villa in Dubai? Our trained crew handles everything...

Why Choose Us for Villa Moving in Dubai:
✅ Fully trained team for large villa furniture
✅ Free doorstep quotation
✅ Premium packing materials included
✅ Same-day villa relocation across Dubai

📞 Call / WhatsApp: +971 50 123 4567
🌐 https://example.ae/villa-movers-dubai

#VillaMoversDubai #DubaiMovers #MoversAndPackersDubai #VillaRelocationUAE #FurnitureMovingDubai","1_villa-movers-in-dubai.png","Design a professional social media banner (1080x1080 pixels, 1:1 ratio) for a Moving Company..."
```

### Implementation

```typescript
export function generateSocialCSV(posts: SocialPost[]): string {
  const BOM = "\uFEFF";
  const headers = ["Date/Time", "Post Content", "Image Name", "Prompt"];

  const escapeCSV = (value: string) => {
    return '"' + value.replace(/"/g, '""') + '"';
  };

  const rows = posts
    .sort(
      (a, b) =>
        new Date(a.postDate).getTime() - new Date(b.postDate).getTime() ||
        a.postNumber - b.postNumber,
    )
    .map((post) => {
      const dateTime = `${format(new Date(post.postDate), "yyyy-MM-dd")} ${post.postTime}`;
      return [
        escapeCSV(dateTime),
        escapeCSV(post.fullCaption),
        escapeCSV(post.imageName),
        escapeCSV(post.bannerPrompt),
      ].join(",");
    });

  return BOM + [headers.map(escapeCSV).join(","), ...rows].join("\n");
}
```
