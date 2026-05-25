import { getProxyBaseUrl } from './integrationConfig';

export interface ScraperResult {
  productName: string;
  detectedPrice?: number;
  sourceDomain?: string;
  imageUrl?: string;
}

export const scraperService = {
  async fetchProductFromUrl(url: string): Promise<ScraperResult> {
    const baseUrl = await getProxyBaseUrl();
    if (!baseUrl) {
      throw new Error('Product scraper is not configured.');
    }

    const response = await fetch(`${baseUrl}/api/scrape-product`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ url }),
    });

    if (!response.ok) {
      throw new Error('Failed to fetch product details.');
    }

    const body = (await response.json()) as {
      productName?: string;
      detectedPrice?: number;
      sourceDomain?: string;
      imageUrl?: string;
    };

    if (!body.productName) {
      throw new Error('No product details detected.');
    }

    return {
      productName: body.productName,
      detectedPrice: body.detectedPrice,
      sourceDomain: body.sourceDomain,
      imageUrl: body.imageUrl,
    };
  },
};
