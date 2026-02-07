// Quick test of the scraper
import { scrapeGuitarCenter } from './src/lib/scraper/guitarCenterScraper.ts';

console.log('Starting scraper test...');

try {
  const listings = await scrapeGuitarCenter();
  console.log('\n✅ Scraper completed successfully!');
  console.log(`Found ${listings.length} listings`);

  if (listings.length > 0) {
    console.log('\nFirst listing:');
    console.log(JSON.stringify(listings[0], null, 2));
  }
} catch (error) {
  console.error('\n❌ Scraper failed:');
  console.error(error);
  process.exit(1);
}
