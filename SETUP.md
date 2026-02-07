# Guitar Center Used Gear Scraper - Setup Guide

## System Requirements

This application uses Cheerio and Axios to parse Guitar Center's server-rendered HTML.

### Requirements
- Node.js 18+
- npm or yarn
- Internet connection

## Running the Application

### Development Mode
```bash
npm install
npm run dev
```

Visit `http://localhost:4321`

### Production Build
```bash
npm run build
node ./dist/server/entry.mjs
```

## How It Works

1. **First Request:** Server makes HTTP request to Guitar Center, parses HTML with Cheerio, extracts JSON data from `__NEXT_DATA__` script tag (Algolia search results), caches for 5 minutes.

2. **Subsequent Requests (within 5 min):** Response served from in-memory cache.

3. **After Cache Expires:** Next request triggers fresh scrape.

## Rate Limiting & Safety

- **Minimum 10 seconds between scrapes** (enforced globally)
- **5-minute cache TTL** (limits actual scrapes to max 1 per 5 minutes)
- **Circuit breaker** after 3 consecutive failures (5-minute cooldown)
- **30-second timeout** per scrape attempt
- **3 retries** with exponential backoff (1s, 2s, 4s)

## Troubleshooting

### "No Guitar Center data found"
Guitar Center changed their page structure. The `__NEXT_DATA__` script tag or its internal structure has changed. You'll need to inspect the page source and update the scraper.

### "Circuit breaker active"
Too many scrape failures occurred. Wait 5 minutes for automatic reset.

### "Rate limit - please wait"
Multiple requests within 10 seconds. Use the cached data or wait.

### No listings appear
Check the server console logs for errors. Common issues:
- Guitar Center changed their `__NEXT_DATA__` structure
- Network/timeout issues
- Guitar Center blocking the request (unlikely with standard HTTP requests)

## Architecture

- **SSR Mode:** Server-side rendering with `@astrojs/node` adapter
- **Scraper:** `cheerio` + `axios` for parsing HTML and extracting JSON data
- **Data Source:** Extracts pre-rendered data from Next.js `__NEXT_DATA__` (Algolia results)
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
