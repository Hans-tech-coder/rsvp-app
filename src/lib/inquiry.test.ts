import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createInquiryLimit, EMPTY_INQUIRY, inquiryEmail, inquiryProblem, MAX_PER_VISITOR, MAX_TOTAL, readInquiry, TRAP_FIELD, WINDOW_MS } from './inquiry';

const sendEmail = vi.hoisted(() => vi.fn());
vi.mock('@/lib/email/sender', () => ({ sendEmail, senderAddress: () => 'owner@example.com' }));
vi.mock('next/headers', () => ({ headers: async () => new Headers({ 'x-real-ip': '203.0.113.5' }) }));

const good = { name: 'Ana Reyes', email: 'ana@example.com', phone: '', date: 'June 2028', message: 'Hello' };
const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
};

describe('inquiry', () => {
  it('trims fields and keeps line breaks only in the message', () => {
    expect(readInquiry(form({ ...good, name: ' Ana\r\nBcc: x ', message: ' a\nb ' }))).toMatchObject({ name: 'Ana Bcc: x', message: 'a\nb' });
    expect(readInquiry(new FormData())).toEqual(EMPTY_INQUIRY);
  });

  it('asks for a name, one real address and a message', () => {
    expect(inquiryProblem(good)).toBeNull();
    for (const bad of [{ name: '' }, { message: '' }, { email: 'ana@example' }, { email: 'a@example.com,b@example.com' }, { message: 'x'.repeat(2001) }]) {
      expect(inquiryProblem({ ...good, ...bad })).toBeTruthy();
    }
  });

  it('caps one visitor and everyone together, per window', () => {
    const allow = createInquiryLimit();
    for (let i = 0; i < MAX_PER_VISITOR; i++) expect(allow('a', 0)).toBe(true);
    expect(allow('a', 1)).toBe(false);
    for (let i = MAX_PER_VISITOR; i < MAX_TOTAL; i++) expect(allow(`v${i}`, 1)).toBe(true);
    expect(allow('new', 1)).toBe(false);
    expect(allow('a', WINDOW_MS + 1)).toBe(true);
  });

  it('escapes what was typed in the HTML email', () => {
    const { html, replyTo } = inquiryEmail({ ...good, message: '<img src=x>' }, 'owner@example.com');
    expect(html).toContain('&lt;img src=x&gt;');
    expect(replyTo).toBe('ana@example.com');
  });
});

describe('sendInquiry', () => {
  const idle = { status: 'idle' as const, values: EMPTY_INQUIRY };
  beforeEach(() => {
    vi.resetModules();
    sendEmail.mockReset();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  const send = async (values: Record<string, string>) => (await import('@/app/actions/inquiry')).sendInquiry(idle, form(values));

  it('emails the owner', async () => {
    sendEmail.mockResolvedValue(true);
    expect((await send(good)).status).toBe('sent');
    expect(sendEmail).toHaveBeenCalledWith(expect.objectContaining({ to: 'owner@example.com', replyTo: good.email }));
  });

  it('says so and keeps the text when nothing was sent', async () => {
    sendEmail.mockResolvedValueOnce(false).mockRejectedValueOnce(new Error('smtp'));
    expect(await send(good)).toMatchObject({ status: 'error', values: good });
    expect(await send(good)).toMatchObject({ status: 'error', values: good });
  });

  it('sends nothing for a bad form or a filled trap field', async () => {
    expect((await send({ ...good, email: 'no' })).status).toBe('error');
    expect((await send({ ...good, [TRAP_FIELD]: 'x' })).status).toBe('sent');
    expect(sendEmail).not.toHaveBeenCalled();
  });
});
