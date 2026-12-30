import { describe, expect, it } from 'vitest';
import { googleCalendarUrl } from './calendarLink';

const venue = { title: 'The Ceremony', calendarStart: '2027-02-23T15:00:00', calendarLoc: 'https://maps.app.goo.gl/a', calendarDesc: 'Dinner & Dance' };
const read = (v: typeof venue) => Object.fromEntries(new URL(googleCalendarUrl(v, 'Set a reminder')).searchParams);

describe('googleCalendarUrl', () => {
  it('is two hours long in Philippine time, with the reminder in the description', () => {
    expect(read(venue)).toEqual({
      action: 'TEMPLATE',
      text: 'Dinner & Dance',
      dates: '20270223T150000/20270223T170000',
      ctz: 'Asia/Manila',
      details: 'Dinner & Dance\n\nSet a reminder',
      location: 'https://maps.app.goo.gl/a',
    });
  });

  it('ends on the next day past midnight', () => {
    expect(read({ ...venue, calendarStart: '2027-12-31T23:00:00' }).dates).toBe('20271231T230000/20280101T010000');
  });

  it('accepts a start without seconds', () => {
    expect(read({ ...venue, calendarStart: '2027-02-23T15:00' }).dates).toBe('20270223T150000/20270223T170000');
  });

  it('falls back to the title and keeps an unreadable start', () => {
    const params = read({ ...venue, calendarDesc: '', calendarStart: 'soon' });
    expect(params).toMatchObject({ text: 'The Ceremony', details: 'Set a reminder', dates: 'soon/soon' });
  });
});
