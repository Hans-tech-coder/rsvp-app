"use client";

import { useActionState, useEffect, useRef } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { sendInquiry } from '@/app/actions/inquiry';
import { EMPTY_INQUIRY, INQUIRY_LIMITS, TRAP_FIELD, type InquiryState } from '@/lib/inquiry';

const START: InquiryState = { status: 'idle', values: EMPTY_INQUIRY };

/** The inquiry form. What was typed comes back in `state.values` after an error, because React empties a form once its action ends. */
export function InquiryForm() {
  const [state, action, pending] = useActionState(sendInquiry, START);
  const done = useRef<HTMLDivElement>(null);
  const { values } = state;

  useEffect(() => {
    if (state.status === 'sent') done.current?.focus();
  }, [state]);

  if (state.status === 'sent') {
    return (
      <div ref={done} tabIndex={-1} role="status" className="lp-tile lp-inquiry-done">
        <Check aria-hidden size={40} strokeWidth={1.5} />
        <h3 className="lp-h3">Your inquiry is on its way.</h3>
        <p>We will reply to the email address you gave.</p>
      </div>
    );
  }

  return (
    <form action={action} className="lp-tile lp-inquiry-form">
      <div className="lp-field">
        <label htmlFor="inquiry-name">Your name</label>
        <input id="inquiry-name" name="name" autoComplete="name" required maxLength={INQUIRY_LIMITS.name} defaultValue={values.name} />
      </div>
      <div className="lp-field">
        <label htmlFor="inquiry-email">Email</label>
        <input id="inquiry-email" name="email" type="email" autoComplete="email" required maxLength={INQUIRY_LIMITS.email} defaultValue={values.email} />
      </div>
      <div className="lp-field">
        <label htmlFor="inquiry-phone">Mobile number <span>(optional)</span></label>
        <input id="inquiry-phone" name="phone" type="tel" autoComplete="tel" maxLength={INQUIRY_LIMITS.phone} defaultValue={values.phone} />
      </div>
      <div className="lp-field">
        <label htmlFor="inquiry-date">Wedding date <span>(optional)</span></label>
        <input id="inquiry-date" name="date" autoComplete="off" placeholder="e.g. June 2028" maxLength={INQUIRY_LIMITS.date} defaultValue={values.date} />
      </div>
      <div className="lp-field lp-field-wide">
        <label htmlFor="inquiry-message">Message</label>
        <textarea id="inquiry-message" name="message" rows={5} required placeholder="e.g. We expect 150 guests and would like to use our own colors." maxLength={INQUIRY_LIMITS.message} defaultValue={values.message} />
      </div>
      <div className="lp-trap" aria-hidden="true">
        <label htmlFor="inquiry-trap">Leave this empty</label>
        <input id="inquiry-trap" name={TRAP_FIELD} tabIndex={-1} autoComplete="off" />
      </div>
      <div className="lp-field-wide lp-inquiry-end">
        <p role="alert" className="lp-inquiry-error">{!pending && state.message}</p>
        <button type="submit" className="lp-btn lp-btn-primary" disabled={pending}>
          {pending ? 'Sending' : 'Send inquiry'}<ArrowRight aria-hidden size={20} strokeWidth={1.5} />
        </button>
        <p className="lp-small">Your details are used only to answer your inquiry.</p>
      </div>
    </form>
  );
}
