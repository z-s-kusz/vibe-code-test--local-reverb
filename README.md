# Guitar Center Used Gear Scraper

A server-side rendered Astro application that scrapes and displays used musical equipment from Guitar Center.

![Astro 5.17.1](https://img.shields.io/badge/Astro-5.17.1-FF5D01?style=flat&logo=astro)
![Node.js SSR](https://img.shields.io/badge/SSR-Node.js-339933?style=flat&logo=node.js)
![Playwright](https://img.shields.io/badge/Scraper-Playwright-45ba4b?style=flat&logo=playwright)

## ✨ Features

- 🎸 **Real-time Scraping** - Fetches up to 100 used gear listings on each page load
- ⚡ **Smart Caching** - In-memory cache with 5-minute TTL for fast repeat visits
- 🛡️ **Rate Limiting** - Circuit breaker pattern prevents excessive scraping
- 🎨 **Responsive Design** - Mobile-friendly grid layout
- 🔄 **SSR Architecture** - Server-side rendering for SEO and performance

## 📦 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Install Playwright System Dependencies
**Important:** Chromium requires system libraries. On Ubuntu/Debian:
```bash
sudo npx playwright install-deps chromium
```

For other systems or manual installation, see [SETUP.md](./SETUP.md).

### 3. Run Development Server
```bash
npm run dev
```

Visit `http://localhost:4321`

⏱️ **First load takes 15-30 seconds** while scraping. Subsequent loads within 5 minutes are instant (cached).

## 🏗️ Production Build

```bash
npm run build
node ./dist/server/entry.mjs
```

## 🔧 Tech Stack

- **Framework:** [Astro 5.17.1](https://astro.build) (SSR mode)
- **Adapter:** [@astrojs/node](https://docs.astro.build/en/guides/integrations-guide/node/)
- **Scraper:** [playwright-chromium](https://playwright.dev/)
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

## 🛠️ Troubleshooting

See [SETUP.md](./SETUP.md) for detailed troubleshooting guide.

**Common Issues:**

- **Missing system libraries:** Run `sudo npx playwright install-deps chromium`
- **"Circuit breaker active":** Wait 5 minutes for automatic reset
- **No listings:** Check console logs - Guitar Center may have changed their HTML

## 📝 Legal & Ethical

- ✅ Personal learning project
- ✅ Respects robots.txt (checked 2026-02-07)
- ✅ Aggressive caching to minimize server load
- ✅ Links attribute listings to Guitar Center
- ❌ Not for commercial use or data resale

## 🚦 Performance

| Scenario | Load Time |
|----------|-----------|
| First Request (cold start) | 15-30 seconds |
| Cached Request | <100ms |
| Cache Miss (warm server) | 15-20 seconds |

**Resource Usage:**
- Memory: ~500MB (Node.js + Chromium)
- Disk: ~300MB (Chromium binary)

## 🌐 Deployment

Requires Node.js hosting (not compatible with edge/serverless):

- [Render](https://render.com/) (Recommended)
- [Railway](https://railway.app/)
- [DigitalOcean App Platform](https://www.digitalocean.com/products/app-platform)
- [Fly.io](https://fly.io/)

**Requirements:**
- Node.js 18+
- 1GB+ RAM
- Ability to install system packages (for Chromium deps)

## 📄 License

MIT - This is a personal learning project. Guitar Center and all listing data belong to their respective owners.

---

**Built with ❤️ using Astro and Playwright**
