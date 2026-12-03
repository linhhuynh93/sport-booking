import { dateSchema, hourSchema, idSchema, phoneSchema, textSchema, z } from '../../lib/validation.js';
import { BOOKING_RULES } from '../catalog/rules.js';
import { addonPicksSchema } from '../addons/addons.js';

/** Khung giờ đặt + lặp hàng tuần */
export const slotSchema = z.object({
  court_id: idSchema,
  date: dateSchema,
  start_hour: hourSchema,
  end_hour: hourSchema,
  repeat_weeks: z.coerce.number().int().min(1).max(BOOKING_RULES.maxRepeatWeeks).default(1),
});

export const quoteSchema = slotSchema.extend({
  voucher_code: textSchema(40),
  addons: addonPicksSchema,
});

export const createBookingSchema = quoteSchema.extend({
  customer_name: textSchema(80),
  customer_phone: z.union([phoneSchema, z.literal('')]).default(''),
  payment_method: z.enum(['cash', 'transfer', 'online', 'corporate']).default('cash'),
  note: textSchema(300),
});

export const cancelSchema = z.object({ reason: textSchema(200) });

export type SlotInput = z.infer<typeof slotSchema>;
export type QuoteInput = z.infer<typeof quoteSchema>;
export type CreateBookingInput = z.infer<typeof createBookingSchema>;
