// The public demo event (/demo): the same site and design as every other event,
// with a made-up couple. Data only, no page code of its own: the content is the
// wedding template (src/lib/templates) plus the fuller sample texts below.
//
//   node scripts/seed-demo-event.mjs            dry run: build and check the content, write nothing
//   node scripts/seed-demo-event.mjs --write    create /demo, or reset it when it exists
//
// A reset deletes everything in the demo first (RSVPs, gift claims, drafts,
// edits, team). Only an event whose doc has `demo: true` is ever reset; any
// other event at that link stops the script.
// The guest page is cached: a reset shows within the hour, or at once after a
// Publish of the demo in the admin.
// Reads FIREBASE_ADMIN_* from .env.local, like sync-content.js.

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import admin from 'firebase-admin';
import dotenv from 'dotenv';
import { createJiti } from 'jiti';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(ROOT, '.env.local'), quiet: true });

const jiti = createJiti(import.meta.url);
const load = (file) => jiti.import(path.join(ROOT, 'src/lib', file));
const { buildTemplateDocs, checkNewEventDetails } = await load('templates/index.ts');
const { person, group, pairsGroup, faq, photo } = await load('templates/shared.ts');
const { buildEventSite } = await load('eventSite.ts');
const { CONTENT_DEFAULTS } = await load('weddingContent.ts');

const EVENT_ID = 'demo';
const WRITE = process.argv.includes('--write');

// Must stay in the future, or the countdown shows zeros. Texts below follow it.
const START = '2027-12-18T15:00';

// Made for the demo, in the event's own Blob folder.
const ORDER_OF_EVENTS = 'https://zclb8o6hebl8hcyr.public.blob.vercel-storage.com/events/demo/images/order-of-events.jpg';

/** Filled in on the code screen. Demo codes never run out (src/app/actions/rsvp.ts). */
const DEMO_CODE = 'TRYME2';
const INVITE_CODES = [DEMO_CODE, 'TRYME3', 'TRYME4', 'TRYME5', 'TRYME6'];

const attire = (type, url) => ({ type, url });
const outfit = (file) => `/images/dresscode/${file}`;
const shop = (words) => `https://shopee.ph/search?keyword=${encodeURIComponent(words)}`;

const GIFTS = [
  ['Air Fryer', 3], ['Rice Cooker', 3], ['Stand Mixer', 2], ['Non-Stick Cookware Set', 3],
  ['Dinnerware Set', 3], ['Coffee Maker', 2], ['Cordless Vacuum', 2], ['Bed Sheet Set', 5],
];

function buildDocs() {
  const details = checkNewEventDetails({
    name: 'Miguel & Isabel’s Wedding',
    hosts: ['Miguel', 'Isabel'],
    start: START,
    venue: 'Casa Amihan Garden',
    address: 'Sample Road',
    city: 'Tagaytay City',
    palette: 'burgundy-gold',
  });
  if (typeof details === 'string') throw new Error(details);
  const docs = buildTemplateDocs(details);

  docs.welcomeScreen.bottomText2 = 'On Saturday, the eighteenth of December, two thousand twenty-seven';

  docs.ourStory.items = [
    {
      date: 'EARLY STAGE', title: 'Two Strangers, One City', image: photo('wedding-aisle'),
      description: 'We grew up only a few streets apart and never knew it. Same bakery, same jeepney route, same Sunday park. It took us twenty years to finally say hello.',
    },
    {
      date: 'JUNE 2018', title: 'The First Hello', image: photo('wedding-place-card'),
      description: 'A mutual friend saved two seats at the same table. One of us talked too much, the other laughed at every joke, and neither of us wanted the dinner to end.',
    },
    {
      date: 'FEBRUARY 2019', title: 'Officially Us', image: photo('wedding-hands'),
      description: 'After months of long walks and even longer phone calls, we stopped pretending we were just friends. Everyone around us already knew.',
    },
    {
      date: 'MAY 2022', title: 'Growing Together', image: photo('wedding-rings-wood'),
      description: 'New jobs, a tiny apartment, and one very stubborn houseplant. Through the busy days and the quiet ones, we learned that home is a person.',
    },
    {
      date: 'DECEMBER 2026', title: 'The Sweetest Question', image: photo('wedding-rings'),
      description: 'A sunrise by the ridge, a thermos of coffee, and a ring hidden in a coat pocket. The answer came before the question was finished: “Yes.”',
    },
    {
      date: 'December 18, 2027', title: 'Our Forever Begins', image: photo('wedding-ring-exchange'),
      description: 'Every chapter has led us here. Surrounded by the people we love most, we begin our greatest adventure.\n\nOn December 18, 2027, we will finally say, “I do.”',
    },
  ];

  const couple = (last, her, him, together = true) => ({
    left: person(`${her} ${last}`, '', 'Mrs.'), right: person(`${him} ${last}`, '', 'Mr.'), together,
  });
  const sponsors = pairsGroup('principal-sponsors', 'Principal Sponsors', [
    [person('Elena Reyes', '', 'Mrs.'), person('Antonio Garcia', '', 'Mr.')],
    [person('Teresa Lim', '', 'Mrs.'), person('Roberto Cruz', '', 'Mr.')],
    [person('Lourdes Ramos', '', 'Mrs.'), person('Felipe Tan', '', 'Mr.')],
  ]);
  sponsors.pairs.push(
    couple('Mendoza', 'Gloria', 'Ernesto'), couple('Villanueva', 'Cecilia', 'Ricardo'),
    couple('Aquino', 'Marissa', 'Danilo'), couple('Castillo', 'Imelda', 'Rodrigo'),
  );
  docs.entourage.groups = [
    group('parents-bride', 'Parents of the Bride', 'featured', [person('Mr. Jose Santos'), person('Mrs. Rosa Santos')]),
    group('parents-groom', 'Parents of the Groom', 'featured', [person('Mr. Pedro Dela Cruz'), person('Mrs. Carmen Dela Cruz')]),
    sponsors,
    group('maid-of-honor', 'Maid of Honor', 'featured', [person('Sofia Ramos')]),
    group('best-man', 'Best Man', 'featured', [person('Gabriel Torres')]),
    group('bridesmaids', 'Bridesmaids', 'list', ['Bea Villanueva', 'Carla Aquino', 'Dana Castillo', 'Ella Navarro', 'Faith Lopez', 'Grace Rivera'].map((n) => person(n))),
    group('groomsmen', 'Groomsmen', 'list', ['Paolo Navarro', 'Rico Domingo', 'Enzo Flores', 'Marco Salazar', 'Luis Mercado', 'Nico Fernandez'].map((n) => person(n))),
    group('flower-girls', 'Flower Girls', 'list', [person('Mia Santos'), person('Chloe Ramos')]),
    group('ring-bearers', 'Ring Bearer', 'list', [person('Lucas Dela Cruz')]),
  ];

  docs.details.orderOfEventsImage = ORDER_OF_EVENTS;
  const [ceremony, reception] = docs.details.venues;
  // The venues are invented, so the map only points at the city.
  const map = 'https://www.google.com/maps/search/?api=1&query=Tagaytay+City%2C+Cavite';
  Object.assign(ceremony, { location: 'Sample Garden Chapel', mapLink: map, calendarLoc: map, image: photo('wedding-aisle') });
  Object.assign(reception, {
    subtitle: 'The Dinner & Ball', time: '6:00 PM', calendarStart: '2027-12-18T18:00:00',
    mapLink: map, calendarLoc: map, image: photo('wedding-hall'),
  });

  Object.assign(docs.dressCode, {
    header: { subtitle: 'The Style Guideline', title: 'La Palette de l’Amour' },
    title: 'Be it Formal',
    colors: [
      { name: 'Dark Burgundy', hex: '#4A1519' }, { name: 'Deep Burgundy', hex: '#841B2D' },
      { name: 'Antique Gold', hex: '#BFA071' }, { name: 'Soft Blush', hex: '#D2B1A2' },
      { name: 'Warm Sand', hex: '#E2B097' },
    ],
    inspirationImages: [
      attire('Principal Sponsor - Ladies', outfit('ladies5.jpeg')), attire('Principal Sponsor - Gentlemen', outfit('gentlemen4.jpg')),
      attire('Guest - Ladies', outfit('ladies3.jpg')), attire('Guest - Gentlemen', outfit('gentlemen3.jpg')),
      attire('Guest - Ladies', outfit('ladies4.jpeg')), attire('Guest - Gentlemen', outfit('gentlemen5.jpg')),
      attire('Guest - Ladies', outfit('ladies6.jpeg')), attire('Guest - Gentlemen', outfit('gentlemen7.jpg')),
    ],
  });

  docs.gallery.images = [
    'wedding-bouquet', 'wedding-ring-exchange', 'wedding-centerpiece', 'attire-pearls-gown', 'wedding-hands', 'wedding-hall', 'attire-tuxedo',
    'wedding-bouquets', 'wedding-aisle', 'attire-necklace-gown', 'wedding-table', 'wedding-rings', 'attire-tuxedo-boutonniere', 'wedding-place-card',
  ].map(photo);

  docs.faq.items = [
    faq('Can I bring a plus one?', 'We have reserved a seat for each guest named on your invitation and invite code. Thank you for understanding.'),
    faq('Can I bring my children?', 'We love your little ones, but this will be an adults-only celebration. We hope you enjoy a relaxing night out with us!'),
    faq('What if I cannot attend?', 'Please still send your RSVP and choose “Regretfully Declines”, or give the name of your proxy, so we can plan our guest list.'),
    faq('What time should I arrive?', 'The ceremony starts at 3:00 PM. Please arrive 30 minutes early to find your seat.'),
    faq('Is there a dress code?', 'Yes: formal attire. See the Dress Code page for our colors and ideas.'),
    faq('Can I take photos or videos?', 'We kindly ask for an unplugged ceremony. Feel free to take photos at the reception!'),
    faq('Where is the venue and is parking available?', 'Both venues are in Tagaytay City, with free parking for all guests at the entrance.'),
    faq('Can I give gifts or cash?', 'Your presence is the greatest gift. If you wish to give, the options are on the Registry page.'),
    faq('Who can I contact for questions?', 'This is a demo website, so there is no one to call. Your own contact details will appear here.'),
  ];

  docs.entranceScreen.demoCode = DEMO_CODE;
  // Demo RSVPs are neither saved (src/app/actions/rsvp.ts) nor emailed (src/lib/email/sendRsvpConfirmation.ts).
  docs.siteText = {
    entrance: { instructions: `This is a demo. Try the RSVP form\nwith the code ${DEMO_CODE}` },
    rsvp: { hints: { email: 'This is a demo: nothing is saved or emailed.' } },
  };

  return docs;
}

/** Stops the script when anything of the first couple's site would reach the page. */
function checkNothingPersonal(docs) {
  const PERSONAL = ['hans', 'czay', 'tarlac', 'camiling', 'paniqui', 'obena', 'presto', '995 179', '945 728', 'february 23, 2027', 'dokn', 'southville', 'vimeo'];
  // Everything the page sends to the browser: the demo's docs over the built-in defaults.
  const shown = JSON.stringify(buildEventSite(docs, CONTENT_DEFAULTS)).toLowerCase();
  const found = PERSONAL.filter((word) => shown.includes(word));
  const files = [...shown.matchAll(/https:\/\/[^"]*blob\.vercel-storage\.com\/([^"]*)/g)].map((m) => m[1]);
  found.push(...files.filter((file) => !file.startsWith(`events/${EVENT_ID}/`)));
  if (found.length) throw new Error(`Personal content in the demo: ${found.join(', ')}`);
}

async function main() {
  const docs = buildDocs();
  checkNothingPersonal(docs);
  console.log(`Content OK: ${Object.keys(docs).join(', ')}`);

  const key = process.env.FIREBASE_ADMIN_PRIVATE_KEY;
  if (!key) throw new Error('FIREBASE_ADMIN_PRIVATE_KEY (and _PROJECT_ID, _CLIENT_EMAIL) missing from .env.local');
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FIREBASE_ADMIN_PROJECT_ID,
      clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
      privateKey: key.replace(/\\n/g, '\n'),
    }),
  });
  const db = admin.firestore();
  const ref = db.doc(`events/${EVENT_ID}`);
  const existing = await ref.get();
  if (existing.exists && existing.get('demo') !== true) throw new Error(`events/${EVENT_ID} exists and is not a demo. Nothing written.`);
  if (!WRITE) {
    console.log(`Dry run: would ${existing.exists ? 'reset' : 'create'} events/${EVENT_ID}. Add --write to do it.`);
    return;
  }

  if (existing.exists) await db.recursiveDelete(ref);
  const now = admin.firestore.FieldValue.serverTimestamp();
  const batch = db.batch();
  batch.create(ref, {
    slug: EVENT_ID, name: 'Demo: Miguel & Isabel', siteName: 'Miguel & Isabel',
    type: 'wedding', status: 'active', demo: true, createdAt: now, createdBy: 'script',
  });
  for (const [id, data] of Object.entries(docs)) batch.create(ref.collection('content').doc(id), data);
  for (const inviteCode of INVITE_CODES) {
    batch.create(ref.collection('guests').doc(inviteCode), { inviteCode, codeStatus: 'unused', isCopied: false, createdAt: now });
  }
  for (const [name, maxCount] of GIFTS) {
    batch.create(ref.collection('registryGifts').doc(), { name, link: shop(name), maxCount, currentCount: 0, isFull: false, createdAt: now });
  }
  await batch.commit();
  console.log(`${existing.exists ? 'Reset' : 'Created'} events/${EVENT_ID}: ${INVITE_CODES.length} invite codes, ${GIFTS.length} gifts.`);
}

main().then(() => process.exit(0), (error) => {
  console.error(error.message);
  process.exit(1);
});
