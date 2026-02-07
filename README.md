# Guitar Center Used Gear Scraper

A server-side rendered Astro application that scrapes and displays used musical equipment from Guitar Center.

![Astro 5.17.1](https://img.shields.io/badge/Astro-5.17.1-FF5D01?style=flat&logo=astro)
![Node.js SSR](https://img.shields.io/badge/SSR-Node.js-339933?style=flat&logo=node.js)
![Cheerio](https://img.shields.io/badge/Scraper-Cheerio-F5A724?style=flat)

## Features

- 🎸 **Data Extraction** - Parses product listings from Guitar Center's used gear page
- ⚡ **Caching** - In-memory cache with 5-minute TTL
- 🛡️ **Rate Limiting** - Circuit breaker pattern prevents excessive scraping
- 🎨 **Responsive Design** - Mobile-friendly grid layout
- 🔄 **SSR Architecture** - Server-side rendering
- 📦 **No System Dependencies** - Uses Cheerio for HTML parsing

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Development Server
```bash
npm run dev
```

Visit `http://localhost:4321`

## 🏗️ Production Build

```bash
npm run build
node ./dist/server/entry.mjs
```

## 🔧 Tech Stack

- **Framework:** [Astro 5.17.1](https://astro.build) (SSR mode)
- **Adapter:** [@astrojs/node](https://docs.astro.build/en/guides/integrations-guide/node/)
- **Scraper:** [Cheerio](https://cheerio.js.org/) + [Axios](https://axios-http.com/)
- **Parser:** Extracts data from Next.js `__NEXT_DATA__` (Algolia search results)
- **Runtime:** Node.js

## 📁 Project Structure

```
/
├── src/
│   ├── components/
│   │   ├── GearListing.astro  # Individual product card
│   │   └── GearGrid.astro      # Grid container
│   ├── layouts/
│   │   └── Layout.astro        # Base HTML layout
│   ├── lib/
│   │   ├── cache/
│   │   │   └── cacheManager.ts # Caching logic
│   │   └── scraper/
│   │       ├── guitarCenterScraper.ts  # Main scraper
│   │       └── types.ts        # TypeScript interfaces
│   └── pages/
│       └── index.astro         # Homepage (SSR)
├── SETUP.md                    # Detailed setup guide
└── package.json
```

## 🚀 How It Works

1. User visits homepage
2. Server checks in-memory cache
3. **Cache hit:** Returns cached listings instantly
4. **Cache miss:** Launches headless Chrome, scrapes Guitar Center, caches results
5. Data rendered server-side and sent to browser

## ⚙️ Configuration

Edit `src/lib/scraper/guitarCenterScraper.ts` to adjust:

- `MIN_SCRAPE_INTERVAL` - Minimum time between scrapes (default: 10 seconds)
- `SCRAPE_TIMEOUT` - Max time per scrape attempt (default: 30 seconds)
- `CIRCUIT_BREAKER_THRESHOLD` - Failures before circuit breaker (default: 3)
- `CIRCUIT_BREAKER_COOLDOWN` - Circuit breaker reset time (default: 5 minutes)

Edit `src/lib/cache/cacheManager.ts` to adjust:

- `TTL` - Cache time-to-live (default: 5 minutes)

## Troubleshooting

**Common Issues:**

- **"Circuit breaker active":** Wait 5 minutes for automatic reset after repeated failures
- **"No Guitar Center data found":** Guitar Center changed their page structure (update scraper)
- **Empty listings:** Check console logs - `__NEXT_DATA__` structure may have changed

## Legal & Ethical

- Personal learning project
- Respects robots.txt (checked 2026-02-07)
- Caching to minimize server load
- Links attribute listings to Guitar Center
- Not for commercial use or data resale

## Deployment

Compatible with Node.js hosting platforms:

- [Render](https://render.com/)
- [Railway](https://railway.app/)
- [DigitalOcean App Platform](https://www.digitalocean.com/products/app-platform)
- [Fly.io](https://fly.io/)
- [Vercel](https://vercel.com/)
- [Netlify](https://netlify.com/)

**Requirements:**
- Node.js 18+
- 512MB+ RAM

## 📄 License

MIT - This is a personal learning project. Guitar Center and all listing data belong to their respective owners.

---

**Built with ❤️ using Astro and Playwright**
