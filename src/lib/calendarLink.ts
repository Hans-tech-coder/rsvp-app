// Add to Calendar button of a venue card (DetailsScreen).

/** `calendarStart` holds no time zone; every venue is in the Philippines. */
const EVENT_TIME_ZONE = 'Asia/Manila';
/** Venues have no end time; without one Google would show 3:00pm to 3:00pm. */
const EVENT_HOURS = 2;

type CalendarVenue = { title: string; calendarStart: string; calendarLoc: string; calendarDesc: string };

/** 2027-02-23T15:00:00 (+ hours) -> 20270223T150000. Plain clock math: UTC only keeps the browser's zone out. */
function stamp(local: string, addHours: number): string {
  const date = new Date(`${local}Z`);
  // An odd value typed in the admin still opens the calendar, without a length
  if (Number.isNaN(date.getTime())) return local.replace(/[-:]/g, '');
  date.setUTCHours(date.getUTCHours() + addHours);
  return date.toISOString().slice(0, 19).replace(/[-:]/g, '');
}

/**
 * Google Calendar's new-event page, filled in. The link cannot set a
 * notification (that is each guest's own default), so `reminder` goes in the
 * description to ask for one.
 */
export function googleCalendarUrl(venue: CalendarVenue, reminder: string): string {
  const start = venue.calendarStart.trim();
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: venue.calendarDesc || venue.title,
    dates: `${stamp(start, 0)}/${stamp(start, EVENT_HOURS)}`,
    ctz: EVENT_TIME_ZONE,
    details: [venue.calendarDesc, reminder].filter(Boolean).join('\n\n'),
    location: venue.calendarLoc,
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}
