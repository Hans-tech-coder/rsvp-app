'use server';

import { headers } from 'next/headers';
import { sendEmail, senderAddress } from '@/lib/email/sender';
import { createInquiryLimit, EMPTY_INQUIRY, inquiryEmail, inquiryProblem, readInquiry, TRAP_FIELD, type InquiryState } from '@/lib/inquiry';
import { visitorIp } from '@/lib/inviteRateLimit';

const allowInquiry = createInquiryLimit();

/**
 * Landing page inquiry form: emails the owner (INQUIRY_EMAIL, else the sending
 * Gmail account) with the visitor as reply-to. Public, so nothing here may
 * return an address or anything of an event. No copy goes to the visitor: that
 * would let anyone send mail to strangers from this account.
 */
export async function sendInquiry(_previous: InquiryState, form: FormData): Promise<InquiryState> {
  const values = readInquiry(form);
  const problem = inquiryProblem(values);
  if (problem) return { status: 'error', message: problem, values };
  if (form.get(TRAP_FIELD)) return { status: 'sent', values: EMPTY_INQUIRY };

  if (!allowInquiry(visitorIp(await headers()), Date.now())) {
    return { status: 'error', message: 'We received several inquiries already. Please try again in an hour.', values };
  }

  try {
    const to = process.env.INQUIRY_EMAIL?.trim() || senderAddress();
    if (to && await sendEmail(inquiryEmail(values, to))) return { status: 'sent', values: EMPTY_INQUIRY };
  } catch (error) {
    console.error('Inquiry email failed:', error);
  }
  return { status: 'error', message: 'Your inquiry was not sent. Please try again later.', values };
}
