import { getRazorpayInstance } from './razorpayClient';
import { storage } from './storage';

export class RazorpayService {
  async createOrder(
    amount: number,
    hackathonId: string,
    userId: string,
    email: string
  ) {
    const razorpay = getRazorpayInstance();
    
    const order = await razorpay.orders.create({
      amount: Math.round(amount * 100), // Convert to paise
      currency: 'INR',
      receipt: `hackathon_${hackathonId}_${userId}`,
      notes: {
        hackathonId,
        userId,
        email,
      },
    });

    return order;
  }

  async verifyPayment(
    orderId: string,
    paymentId: string,
    signature: string
  ): Promise<boolean> {
    const razorpay = getRazorpayInstance();
    const crypto = require('crypto');

    const body = orderId + '|' + paymentId;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!)
      .update(body)
      .digest('hex');

    return expectedSignature === signature;
  }

  async fetchPayment(paymentId: string) {
    const razorpay = getRazorpayInstance();
    return await razorpay.payments.fetch(paymentId);
  }

  async fetchOrder(orderId: string) {
    const razorpay = getRazorpayInstance();
    return await razorpay.orders.fetch(orderId);
  }
}

export const razorpayService = new RazorpayService();
