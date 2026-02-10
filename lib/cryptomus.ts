import crypto from 'crypto';

interface CryptomusPaymentParams {
  amount: string;
  currency: string;
  order_id: string;
  url_return?: string;
  url_callback?: string;
  is_payment_multiple?: boolean;
  lifetime?: number;
  to_currency?: string;
}

interface CryptomusPaymentResponse {
  state: number;
  result: {
    uuid: string;
    order_id: string;
    amount: string;
    payment_amount: string | null;
    payer_amount: string | null;
    discount_percent: number | null;
    discount: string | null;
    payer_currency: string | null;
    currency: string;
    merchant_amount: string | null;
    network: string | null;
    address: string | null;
    from: string | null;
    txid: string | null;
    payment_status: string;
    url: string;
    expired_at: number;
    status: string;
    is_final: boolean;
    additional_data: string | null;
    created_at: string;
    updated_at: string;
  };
}

export class CryptomusClient {
  private apiKey: string;
  private merchantId: string;
  private baseUrl = 'https://api.cryptomus.com/v1';

  constructor(apiKey: string, merchantId: string) {
    this.apiKey = apiKey;
    this.merchantId = merchantId;
  }

  private generateSignature(data: any): string {
    const jsonString = JSON.stringify(data);
    const base64Data = Buffer.from(jsonString).toString('base64');
    const signature = crypto
      .createHash('md5')
      .update(base64Data + this.apiKey)
      .digest('hex');
    return signature;
  }

  async createPayment(params: CryptomusPaymentParams): Promise<CryptomusPaymentResponse> {
    const data = {
      ...params,
      merchant: this.merchantId,
    };

    const signature = this.generateSignature(data);

    const response = await fetch(`${this.baseUrl}/payment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'merchant': this.merchantId,
        'sign': signature,
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Cryptomus API Error: ${JSON.stringify(error)}`);
    }

    return response.json();
  }

  async getPaymentInfo(orderId: string): Promise<CryptomusPaymentResponse> {
    const data = {
      order_id: orderId,
      merchant: this.merchantId,
    };

    const signature = this.generateSignature(data);

    const response = await fetch(`${this.baseUrl}/payment/info`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'merchant': this.merchantId,
        'sign': signature,
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Cryptomus API Error: ${JSON.stringify(error)}`);
    }

    return response.json();
  }

  verifyWebhook(signature: string, data: any): boolean {
    const calculatedSignature = this.generateSignature(data);
    return signature === calculatedSignature;
  }
}

export const cryptomus = new CryptomusClient(
  process.env.CRYPTOMUS_API_KEY || '',
  process.env.CRYPTOMUS_MERCHANT_ID || ''
);
