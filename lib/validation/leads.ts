import { z } from 'zod';

const optionalTrimmedString = (max: number) =>
  z.string().trim().max(max).optional().default('');

export const contactLeadSchema = z.object({
  name: z.string().trim().min(1, 'Name and email are required fields.').max(100),
  email: z.string().trim().email('Please enter a valid email address.').max(150),
  message: optionalTrimmedString(3000),
  phone: optionalTrimmedString(50),
  subject: z.string().trim().max(200).optional().default('General Inquiry'),
  company: optionalTrimmedString(150),
  country: optionalTrimmedString(100),
  jobTitle: optionalTrimmedString(100),
  reason: optionalTrimmedString(100),
  recaptchaToken: z.string().trim().optional(),
  attribution: z.unknown().optional(),
});

export const appointmentLeadSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name and email are required fields for appointment booking.')
    .max(100),
  email: z.string().trim().email('Please enter a valid email address.').max(150),
  website: optionalTrimmedString(200),
  revenue: optionalTrimmedString(50),
  selectedDate: optionalTrimmedString(80),
  selectedTime: optionalTrimmedString(50),
  phone: optionalTrimmedString(50),
  notes: optionalTrimmedString(2000),
  attribution: z.unknown().optional(),
});

export type ContactLeadInput = z.infer<typeof contactLeadSchema>;
export type AppointmentLeadInput = z.infer<typeof appointmentLeadSchema>;
