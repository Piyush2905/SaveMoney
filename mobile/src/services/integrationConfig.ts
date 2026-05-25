import { storageService } from './storageService';

const PROXY_URL_KEY = 'savemoney.proxy_base_url';

export const getProxyBaseUrl = async () => {
  const custom = (await storageService.getItem(PROXY_URL_KEY))?.trim();
  const envUrl = process.env.EXPO_PUBLIC_PROXY_BASE_URL?.trim();
  const url = custom || envUrl;
  if (!url) {
    return null;
  }
  return url.replace(/\/$/, '');
};

export const setProxyBaseUrl = async (url: string | null) => {
  if (!url || url.trim().length === 0) {
    await storageService.deleteItem(PROXY_URL_KEY);
    return;
  }
  await storageService.setItem(PROXY_URL_KEY, url.trim());
};
