import type { OutgoingEmail } from './email/sender';

// The landing page's inquiry form: reading what was typed, slowing down
// repeats, and the email the owner gets. Nothing is stored. Sent by
// src/app/actions/inquiry.ts.

/** Longest accepted text per field; the form uses the same numbers. */
export const INQUIRY_LIMITS = { name: 100, email: 200, phone: 40, date: 60, message: 2000 } as const;

export type Inquiry = Record<keyof typeof INQUIRY_LIMITS, string>;
export type InquiryState = { status: 'idle' | 'sent' | 'error'; message?: string; values: Inquiry };

/** A field no person sees; only form-filling scripts put something in it. */
export const TRAP_FIELD = 'leave_empty';

export const EMPTY_INQUIRY: Inquiry = { name: '', email: '', phone: '', date: '', message: '' };

// One plain address: it becomes the reply-to, so no lists or display names.
const EMAIL = /^[^\s@<>,;:"()[\]\\]+@[^\s@<>,;:"()[\]\\]+\.[^\s@<>,;:"()[\]\\]+$/;

export function readInquiry(form: FormData): Inquiry {
  const read = (field: keyof Inquiry) => {
    const value = form.get(field);
    const text = typeof value === 'string' ? value.trim() : '';
    return field === 'message' ? text : text.replace(/\s+/g, ' ');
  };
  return { name: read('name'), email: read('email'), phone: read('phone'), date: read('date'), message: read('message') };
}

/** What to fix, or null when the inquiry can be sent. */
export function inquiryProblem(inquiry: Inquiry): string | null {
  if (!inquiry.name) return 'Please enter your name.';
  if (!EMAIL.test(inquiry.email)) return 'Please check your email address, so we can reply.';
  if (!inquiry.message) return 'Please write your message.';
  const fields = Object.keys(INQUIRY_LIMITS) as (keyof Inquiry)[];
  if (fields.some((field) => inquiry[field].length > INQUIRY_LIMITS[field])) return 'That is a little too long. Please shorten it.';
  return null;
}

// Inquiries share the Gmail account (and its daily limit) with the RSVP
// confirmations, so both one visitor and everyone together are capped. Kept in
// memory: each server instance counts on its own and starts at zero.
export const WINDOW_MS = 60 * 60 * 1000;
export const MAX_PER_VISITOR = 3;
export const MAX_TOTAL = 20;

export function createInquiryLimit() {
  let recent: { visitor: string; at: number }[] = [];
  /** Counts this inquiry and returns true, or false when it is one too many. */
  return (visitor: string, now: number): boolean => {
    recent = recent.filter((entry) => now - entry.at < WINDOW_MS);
    if (recent.length >= MAX_TOTAL || recent.filter((entry) => entry.visitor === visitor).length >= MAX_PER_VISITOR) return false;
    recent.push({ visitor, at: now });
    return true;
  };
}

const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

export function inquiryEmail(inquiry: Inquiry, to: string): OutgoingEmail {
  const rows = [
    ['Name', inquiry.name],
    ['Email', inquiry.email],
    ['Mobile', inquiry.phone || 'Not given'],
    ['Wedding date', inquiry.date || 'Not given'],
  ];
  return {
    to,
    fromName: 'Wedding RSVP inquiries',
    replyTo: inquiry.email,
    subject: `Wedding RSVP inquiry from ${inquiry.name}`,
    text: `${rows.map(([label, value]) => `${label}: ${value}`).join('\n')}\n\n${inquiry.message}\n\nReply to this email to answer ${inquiry.name}.`,
    html: `${rows.map(([label, value]) => `<p style="margin:0 0 4px"><strong>${label}:</strong> ${escapeHtml(value)}</p>`).join('')}<p style="margin:16px 0;white-space:pre-wrap">${escapeHtml(inquiry.message)}</p><p>Reply to this email to answer ${escapeHtml(inquiry.name)}.</p>`,
  };
}
