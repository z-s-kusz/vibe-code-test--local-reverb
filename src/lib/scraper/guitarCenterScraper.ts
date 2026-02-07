import axios from 'axios';
import * as cheerio from 'cheerio';
import type { GearListing } from './types';

// Rate limiting and circuit breaker state
let lastScrapeTime = 0;
let consecutiveFailures = 0;
const MIN_SCRAPE_INTERVAL = 10000; // 10 seconds
const CIRCUIT_BREAKER_THRESHOLD = 3;
const CIRCUIT_BREAKER_COOLDOWN = 5 * 60 * 1000; // 5 minutes
const REQUEST_TIMEOUT = 10000; // 10 seconds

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

  // Retry logic with exponential backoff
  const maxRetries = 3;
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const listings = await performScrape();
      lastScrapeTime = Date.now();
      consecutiveFailures = 0; // Reset on success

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
  // Fetch the page HTML
  const response = await axios.get('https://www.guitarcenter.com/Used/', {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.5',
      'Accept-Encoding': 'gzip, deflate, br',
      'Connection': 'keep-alive',
    },
    timeout: REQUEST_TIMEOUT,
  });

  // Load HTML into cheerio
  const $ = cheerio.load(response.data);

  // Find the __NEXT_DATA__ script tag which contains pre-rendered Algolia results
  const nextDataScript = $('#__NEXT_DATA__').html();

  if (!nextDataScript) {
    throw new Error('Could not find __NEXT_DATA__ in page');
  }

  // Parse the JSON data
  const nextData = JSON.parse(nextDataScript);

  // Navigate to the product data
  // The structure is: props.pageProps.serverState.initialResults.guitarcenter.results[0].hits
  const guitarCenterData = nextData?.props?.pageProps?.serverState?.initialResults?.guitarcenter;

  if (!guitarCenterData || !guitarCenterData.results) {
    throw new Error('No Guitar Center data found in __NEXT_DATA__');
  }

  const results = guitarCenterData.results;
  let allHits: any[] = [];

  // Extract hits from all results
  for (const result of results) {
    if (result.hits && Array.isArray(result.hits)) {
      allHits = allHits.concat(result.hits);
    }
  }

  if (allHits.length === 0) {
    throw new Error('No product data found in results');
  }

  // Transform Algolia hits into our GearListing format
  const listings: GearListing[] = allHits.slice(0, 100).map((hit) => {
    const id = hit.productId || hit.objectID || hit.skuId || 'unknown';
    const title = hit.displayName || hit.name || 'Unknown Product';
    const price = hit.price || hit.listPrice || 0;
    const priceFormatted = `$${price.toFixed(2)}`;

    // Construct image URL from imageId
    // Guitar Center image URLs follow the pattern: https://media.guitarcenter.com/is/image/MMGS7/[imageId]-00-264x264.jpg
    let imageUrl: string | null = null;
    if (hit.imageId) {
      imageUrl = `https://media.guitarcenter.com/is/image/MMGS7/${hit.imageId}-00-264x264.jpg`;
    }

    const storeLocation = hit.storeName || (hit.stores && hit.stores[0]) || 'Online';

    // Construct full URL from seoUrl
    const url = hit.seoUrl
      ? `https://www.guitarcenter.com${hit.seoUrl}`
      : `https://www.guitarcenter.com/Used/`;

    return {
      id,
      title,
      price,
      priceFormatted,
      imageUrl,
      storeLocation,
      url,
      scrapedAt: new Date(),
    };
  });

  return listings;
}
