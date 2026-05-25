import { getProxyBaseUrl } from './integrationConfig';

export const sosService = {
  async sendAlert(payload: {
    contacts: Array<{ name: string; emailToSmsAddress?: string | null }>;
    message: string;
  }) {
    const baseUrl = await getProxyBaseUrl();
    if (!baseUrl) {
      return { sent: false, reason: 'Proxy not configured.' };
    }

    try {
      const response = await fetch(`${baseUrl}/api/sos/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        return { sent: false, reason: 'SOS endpoint returned non-200 status.' };
      }

      const data = (await response.json()) as { sent?: boolean; reason?: string };
      return { sent: Boolean(data.sent), reason: data.reason };
    } catch {
      return { sent: false, reason: 'Network request failed.' };
    }
  },
};
