export interface GearListing {
  id: string;
  title: string;
  price: number;
  priceFormatted: string;
  imageUrl: string | null;
  storeLocation: string;
  url: string;
  scrapedAt: Date;
}
