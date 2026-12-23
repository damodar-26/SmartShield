import { Request, Response } from 'express';
import { z } from 'zod';
import { analyzeShoppingSite } from '../services/shopSafetyService';

const shopScanSchema = z.object({
  url: z.string().trim().min(1).max(2048),
  discountPercent: z.number().min(0).max(100).nullable().optional(),
  paymentMethods: z.string().max(500).optional(),
  contactPage: z.enum(['unknown', 'present', 'missing']).optional(),
  refundPolicy: z.enum(['unknown', 'present', 'missing']).optional(),
  privacyPolicy: z.enum(['unknown', 'present', 'missing']).optional(),
});

export const shopSafetyController = {
  analyze(req: Request, res: Response) {
    const parsed = shopScanSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: 'Provide a URL and valid optional store details.',
      });
    }

    try {
      const data = analyzeShoppingSite(parsed.data);
      return res.status(200).json({ success: true, data });
    } catch (error: unknown) {
      return res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : 'Unable to analyze this URL.',
      });
    }
  },
};
