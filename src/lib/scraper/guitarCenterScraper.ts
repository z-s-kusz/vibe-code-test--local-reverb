import { chromium } from 'playwright-chromium';
import type { GearListing } from './types';

// Rate limiting and circuit breaker state
let lastScrapeTime = 0;
let consecutiveFailures = 0;
const MIN_SCRAPE_INTERVAL = 10000; // 10 seconds
const CIRCUIT_BREAKER_THRESHOLD = 3;
const CIRCUIT_BREAKER_COOLDOWN = 5 * 60 * 1000; // 5 minutes
const SCRAPE_TIMEOUT = 30000; // 30 seconds

export async function scrapeGuitarCenter(): Promise<GearListing[]> {
  // Circuit breaker check
  if (consecutiveFailures >= CIRCUIT_BREAKER_THRESHOLD) {
    const timeSinceLastFailure = Date.now() - lastScrapeTime;
    if (timeSinceLastFailure < CIRCUIT_BREAKER_COOLDOWN) {
      console.log('[SCRAPER] Circuit breaker active, returning empty array');
      throw new Error('Circuit breaker active - too many consecutive failures');
    } else {
      // Reset circuit breaker after cooldown
      consecutiveFailures = 0;
    }
  }

  // Rate limiting check (skip if this is the first scrape)
  if (lastScrapeTime > 0) {
    const timeSinceLastScrape = Date.now() - lastScrapeTime;
    if (timeSinceLastScrape < MIN_SCRAPE_INTERVAL) {
      console.log('[SCRAPER] Rate limit hit, skipping scrape');
      throw new Error('Rate limit - please wait before scraping again');
    }
  }

  console.log('[SCRAPER]', {
    timestamp: new Date().toISOString(),
    event: 'scrape_started',
    cached: false
  });

  // Retry logic with exponential backoff
  const maxRetries = 3;
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const listings = await performScrape();
      lastScrapeTime = Date.now();
      consecutiveFailures = 0; // Reset on success

      console.log('[SCRAPER]', {
        timestamp: new Date().toISOString(),
        event: 'scrape_completed',
        listingsCount: listings.length,
        attempt
      });

      return listings;
    } catch (error) {
      lastError = error as Error;
      console.error(`[SCRAPER] Attempt ${attempt}/${maxRetries} failed:`, error);

      if (attempt < maxRetries) {
        const delay = Math.pow(2, attempt - 1) * 1000; // 1s, 2s, 4s
        console.log(`[SCRAPER] Retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  // All retries failed
  lastScrapeTime = Date.now();
  consecutiveFailures++;
  throw lastError || new Error('Scraping failed after all retries');
}

async function performScrape(): Promise<GearListing[]> {
  let browser;

  try {
    // Launch browser with stealth configuration
    browser = await chromium.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-blink-features=AutomationControlled',
        '--disable-dev-shm-usage'
      ]
    });

    const context = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    });

    const page = await context.newPage();

    // Set timeout for the entire scraping operation
    page.setDefaultTimeout(SCRAPE_TIMEOUT);

    // Navigate to Guitar Center used gear page
    console.log('[SCRAPER] Navigating to Guitar Center...');
    await page.goto('https://www.guitarcenter.com/Used/', {
      waitUntil: 'networkidle',
      timeout: SCRAPE_TIMEOUT
    });

    // Wait for product listings to appear (Algolia search results)
    console.log('[SCRAPER] Waiting for listings to load...');
    await page.waitForSelector('.productlist-item, [data-testid="product-card"], .product-card', {
      timeout: SCRAPE_TIMEOUT
    });

    // Give the page extra time to fully render
    await page.waitForTimeout(2000);

    // Extract listings
    console.log('[SCRAPER] Extracting listing data...');
    const listings = await page.evaluate(() => {
      const results: any[] = [];

      // Try multiple selector patterns (Guitar Center may change their HTML)
      const productSelectors = [
        '.productlist-item',
        '[data-testid="product-card"]',
        '.product-card',
        '.plp-product-gallery .product'
      ];

      let products: Element[] = [];
      for (const selector of productSelectors) {
        products = Array.from(document.querySelectorAll(selector));
        if (products.length > 0) break;
      }

      console.log(`Found ${products.length} products`);

      for (let i = 0; i < Math.min(products.length, 100); i++) {
        const product = products[i];

        try {
          // Extract title
          const titleEl = product.querySelector('.product-name, [data-testid="product-title"], h3, h2');
          const title = titleEl?.textContent?.trim() || 'Unknown Product';

          // Extract price
          const priceEl = product.querySelector('[data-testid="product-price"], .price, .product-price');
          const priceText = priceEl?.textContent?.trim() || '$0';
          const priceMatch = priceText.match(/\$?([\d,]+\.?\d*)/);
          const price = priceMatch ? parseFloat(priceMatch[1].replace(',', '')) : 0;

          // Extract image URL
          const imgEl = product.querySelector('img');
          let imageUrl = imgEl?.src || imgEl?.getAttribute('data-src') || null;

          // Clean up image URL (remove query params for cleaner URLs)
          if (imageUrl && imageUrl.includes('?')) {
            imageUrl = imageUrl.split('?')[0];
          }

          // Extract store location
          const storeEl = product.querySelector('.store-name-text, [data-testid="store-name"], .store-location');
          const storeLocation = storeEl?.textContent?.trim() || 'Online';

          // Extract product URL
          const linkEl = product.querySelector('a[href*="/Used/"]');
          const url = linkEl?.getAttribute('href') || '';
          const fullUrl = url.startsWith('http') ? url : `https://www.guitarcenter.com${url}`;

          // Generate ID from URL or index
          const id = url.split('/').pop()?.split('?')[0] || `product-${i}`;

          results.push({
            id,
            title,
            price,
            priceFormatted: priceText,
            imageUrl,
            storeLocation,
            url: fullUrl,
            scrapedAt: new Date().toISOString()
          });
        } catch (err) {
          console.error(`Error parsing product ${i}:`, err);
          // Continue with next product
        }
      }

      return results;
    });

    console.log(`[SCRAPER] Successfully extracted ${listings.length} listings`);

    // Convert scraped dates back to Date objects
    const typedListings: GearListing[] = listings.map(listing => ({
      ...listing,
      scrapedAt: new Date(listing.scrapedAt)
    }));

    return typedListings;

  } finally {
    // Always close the browser
    if (browser) {
      await browser.close();
    }
  }
}
