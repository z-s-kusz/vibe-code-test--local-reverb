# Guitar Center Used Gear Scraper - Setup Guide

## System Requirements

This application uses Playwright with Chromium to scrape dynamically-rendered JavaScript content. Chromium requires certain system libraries to be installed.

### Installing Playwright System Dependencies

On Ubuntu/Debian:
```bash
sudo npx playwright install-deps chromium
```

Or manually install required libraries:
```bash
sudo apt-get update
sudo apt-get install -y \
    libnss3 \
    libnspr4 \
    libatk1.0-0 \
    libatk-bridge2.0-0 \
    libcups2 \
    libdrm2 \
    libxkbcommon0 \
    libxcomposite1 \
    libxdamage1 \
    libxfixes3 \
    libxrandr2 \
    libgbm1 \
    libpango-1.0-0 \
    libcairo2 \
    libasound2
```

## Running the Application

### Development Mode
```bash
npm run dev
```

Visit `http://localhost:4321` - The first load will take 15-30 seconds as it scrapes data.

### Production Build
```bash
npm run build
node ./dist/server/entry.mjs
```

## How It Works

1. **First Request:** Server launches headless Chromium, navigates to Guitar Center's used gear page, waits for dynamic content to load, scrapes 100 listings, caches results for 5 minutes.

2. **Subsequent Requests (within 5 min):** Instant response from cache.

3. **After Cache Expires:** Next request triggers fresh scrape.

## Rate Limiting & Safety

- **Minimum 10 seconds between scrapes** (enforced globally)
- **5-minute cache TTL** (limits actual scrapes to max 1 per 5 minutes)
- **Circuit breaker** after 3 consecutive failures (5-minute cooldown)
- **30-second timeout** per scrape attempt
- **3 retries** with exponential backoff (1s, 2s, 4s)

## Troubleshooting

### "libnspr4.so: cannot open shared object file"
This means Playwright system dependencies are missing. Run the installation command above.

### "Circuit breaker active"
Too many scrape failures occurred. Wait 5 minutes for automatic reset.

### "Rate limit - please wait"
Multiple requests within 10 seconds. Use the cached data or wait.

### No listings appear
Check the server console logs for errors. Common issues:
- Guitar Center changed their HTML structure (selectors need updating)
- Anti-bot detection triggered (try again later)
- Network/timeout issues

## Architecture

- **SSR Mode:** Server-side rendering with `@astrojs/node` adapter
- **Scraper:** `playwright-chromium` for rendering JavaScript-heavy pages
- **Cache:** In-memory with 5-minute TTL
- **Components:** Astro components for card layout and grid

## Files Structure

```
src/
├── components/
│   ├── GearListing.astro    # Individual listing card
│   └── GearGrid.astro        # Grid layout container
├── layouts/
│   └── Layout.astro          # Page layout
├── lib/
│   ├── cache/
│   │   └── cacheManager.ts   # In-memory caching
│   └── scraper/
│       ├── types.ts          # TypeScript interfaces
│       └── guitarCenterScraper.ts  # Main scraping logic
└── pages/
    └── index.astro           # Homepage (SSR)
```

## Legal & Ethical Notes

- **Personal Learning Project:** Not for commercial use
- **Respects robots.txt:** `/Used/` path is allowed
- **Rate Limiting:** Aggressive caching minimizes server impact
- **Attribution:** All links point back to Guitar Center

## Future Enhancements

- Database storage for price history tracking
- Search/filter functionality
- Category/instrument type filtering
- Email alerts for specific items
- Integration with other used gear sites
