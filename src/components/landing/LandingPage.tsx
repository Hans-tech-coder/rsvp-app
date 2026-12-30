import type { ReactNode } from 'react';
import Image, { getImageProps } from 'next/image';
import Link from 'next/link';
import {
  ArrowRight, CircleQuestionMark, ClipboardCheck, Download, ExternalLink, Gift, Mail, MapPin, MessageCircle, Minus, Phone, Plus, Shirt, Users, Wallet,
} from 'lucide-react';
import { CONTACT, SAMPLE_CONTACT } from './contact';
import { DemoStrip } from './DemoStrip';
import { InquiryForm } from './InquiryForm';
import { LandingBehavior } from './LandingBehavior';
import { LandingNav } from './LandingNav';
import { PalettePicker } from './PalettePicker';
import './landing.css';

// The public home page (`/`). It presents the product through the made-up
// wedding at /demo and must never name, show, link to or read a real event:
// no DEFAULT_EVENT_ID, Firestore or wedding-content.json here. Its images in
// public/landing/ are demo screens and stock or generated photos only.

// `square` is a separate phone-width capture for the small thumbnail on phones,
// so no sentence or control is cut off there.
const STEPS = [
  {
    title: 'Send the code', text: 'Give each guest a personal invite code with your wedding link.',
    image: '/landing/demo-rsvp-code.webp', alt: 'Demo invitation with the code TRYME2 filled in above a Confirm attendance button',
  },
  {
    title: 'Open the form', text: 'The guest enters the code to unlock the RSVP form.',
    image: '/landing/demo-rsvp-form.webp', square: '/landing/demo-rsvp-form-square.webp', alt: 'Demo RSVP form with the phone field and Joyfully Accepts selected',
  },
  {
    title: 'Send the reply', text: 'They choose yes or no, add their contact details and can leave a message.',
    image: '/landing/demo-rsvp-thanks.webp', square: '/landing/demo-rsvp-thanks-square.webp', alt: 'Demo thank-you message with a View registry button',
  },
];

const GIFT_FEATURES = [
  { icon: Users, title: 'Set a limit', text: 'Choose how many guests can pick each gift.' },
  { icon: ExternalLink, title: 'Link the item', text: 'Let guests see the exact gift before they choose.' },
  { icon: Wallet, title: 'Welcome cash gifts', text: <>Show bank transfer or <span className="lp-nowrap">e-wallet</span> details.</> },
];

const EDITS = [
  { title: 'Words and photos', text: 'Tell your story with your own pictures.' },
  { title: 'Fonts and music', text: 'Choose a font pairing and add a song.' },
  { title: 'Pages', text: 'Reorder, rename or hide them.' },
];

const ORGANIZER_TASKS = [
  { icon: Mail, text: 'Create and send invite codes' },
  { icon: ClipboardCheck, text: 'See who has replied' },
  { icon: Download, text: 'Export replies to a spreadsheet' },
  { icon: Gift, text: 'Manage gifts and claims' },
];

// Made-up guests, captioned as a sample on the page.
const SAMPLE_GUESTS = [
  ['Andrea Santos', 'Sent', 'Attending'],
  ['Paolo Reyes', 'Sent', 'Attending'],
  ['Carmela Cruz', 'Sent', 'Not attending'],
  ['Luis Navarro', 'Sent', 'Waiting'],
  ['Bea Mercado', 'Not sent', 'Waiting'],
];

const THUMBNAILS = [
  { src: '/landing/organizer-centerpiece.webp', alt: 'Folded napkins and flowers along a prepared table' },
  { src: '/landing/organizer-table.webp', alt: 'Round table with ribbon-tied napkins and a floral centerpiece' },
  { src: '/landing/organizer-bouquet.webp', alt: 'Pink and ivory bridal bouquet' },
  { src: '/landing/organizer-rings.webp', alt: 'Two gold rings on dark wood' },
];

const QUESTIONS = [
  { q: 'Do guests need an account?', a: 'No. They can open the website from your link and use their invite code for the RSVP form.' },
  { q: 'Does it work on phones?', a: 'Yes. Guests can view every page and send their RSVP from a phone.' },
  { q: 'Will the demo save my RSVP?', a: 'No. You can try the RSVP form and choose a gift, and nothing you enter is saved or emailed.' },
  { q: 'Can guests look around without a code?', a: 'Yes. The code is only needed to open the RSVP form.' },
  { q: 'Can we change the design?', a: 'Yes. You can change the words, photos, colors, fonts, music and page order.' },
];

const FOOTER_LINKS = [
  [['RSVP', '#rsvp'], ['Sample wedding', '#demo'], ['Guest pages', '#guest_pages'], ['Gifts', '#registry']],
  [['Design', '#design'], ['For organizers', '#organizer'], ['Questions', '#questions'], ['Inquire', '#inquire'], ['View the demo', '/demo']],
];

const noContact = !Object.values(CONTACT).some(Boolean);
const contactIsSample = noContact && process.env.NODE_ENV === 'development';
const contact = contactIsSample ? SAMPLE_CONTACT : CONTACT;
const CONTACT_LINKS = [
  { icon: Mail, label: 'Email', value: contact.email, href: `mailto:${contact.email}` },
  { icon: Phone, label: 'Call or text', value: contact.phone, href: `tel:${contact.phone.replace(/[^+\d]/g, '')}` },
  { icon: MessageCircle, label: 'Messenger', value: contact.messenger && 'Send us a message', href: contact.messenger },
].filter((link) => link.value);

const ICON = { 'aria-hidden': true, size: 28, strokeWidth: 1.5 } as const;

function DemoButton() {
  return (
    <Link href="/demo" className="lp-btn lp-btn-primary">
      View the demo<ArrowRight aria-hidden size={20} strokeWidth={1.5} />
    </Link>
  );
}

/** Section heading; focusable so an in-page link can move focus to it. */
function Heading({ id, children }: { id: string; children: ReactNode }) {
  return <h2 id={`${id}-title`} tabIndex={-1} className="lp-h2">{children}</h2>;
}

function HeroPhoto() {
  const common = { alt: '', fetchPriority: 'high', loading: 'eager' } as const;
  const { props: { srcSet: landscape } } = getImageProps({ ...common, src: '/landing/hero-table-landscape.webp', width: 2496, height: 1664, sizes: 'max(100vw, 1920px)' });
  const { props: portrait } = getImageProps({ ...common, src: '/landing/hero-table-portrait.webp', width: 1440, height: 2880, sizes: '100vw' });
  return (
    <picture>
      <source media="(min-width: 768px) and (min-aspect-ratio: 1/1)" srcSet={landscape} sizes="max(100vw, 1920px)" />
      <img {...portrait} alt="" className="lp-hero-photo" />
    </picture>
  );
}

export function LandingPage() {
  return (
    <div className="landing">
      <LandingNav />
      <main>
        <section id="top" className="lp-hero landing-dark" aria-labelledby="top-title">
          <HeroPhoto />
          <div className="lp-hero-content lp-wrap">
            <h1 id="top-title" tabIndex={-1}>
              <span className="lp-hero-rise">Your wedding website, </span>
              <span className="lp-hero-rise">with <span className="lp-hero-word">RSVP</span> built in.</span>
            </h1>
            <p className="lp-hero-rise">Share the details, collect replies and keep your gift list in one place your guests can open on any phone.</p>
            <div className="lp-hero-actions lp-hero-rise">
              <DemoButton />
              <a href="#rsvp" className="lp-btn lp-btn-secondary">
                See how RSVP works<ArrowRight aria-hidden size={20} strokeWidth={1.5} />
              </a>
            </div>
          </div>
        </section>

        <section id="rsvp" className="lp-section lp-wrap" aria-labelledby="rsvp-title">
          <div className="lp-intro lp-center">
            <p className="lp-label lp-eyebrow">How it works</p>
            <Heading id="rsvp">One code. One reply.</Heading>
            <p>Each guest uses a personal code to open the RSVP form. No account needed.</p>
          </div>
          <ol className="lp-steps" data-reveal-group>
            {STEPS.map((step, i) => (
              <li key={step.title} className="lp-tile" data-reveal="sequence-x" data-reveal-delay={i * 70}>
                <div className="lp-media">
                  <Image src={step.image} alt={step.alt} width={1260} height={900} sizes="(min-width: 900px) 440px, (min-width: 768px) 40vw, 95vw" className={step.square && 'lp-step-wide'} />
                  {step.square && <Image src={step.square} alt={step.alt} width={680} height={680} sizes="(min-width: 768px) 1px, 40vw" className="lp-step-square" />}
                </div>
                <div className="lp-step-text">
                  <p className="lp-label">Step {i + 1}</p>
                  <h3 className="lp-h3">{step.title}</h3>
                  <p>{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="lp-steps-end lp-center">
            <p>In the demo, TRYME2 is already filled in. Your demo reply is not saved or emailed.</p>
            <DemoButton />
          </div>
        </section>

        <section id="demo" className="lp-section" aria-labelledby="demo-title">
          <div className="lp-wrap lp-demo-head">
            <div className="lp-demo-title">
              <p className="lp-label lp-eyebrow">Sample wedding</p>
              <Heading id="demo">Meet Miguel and Isabel, our made-up couple.</Heading>
            </div>
            <p>Look through their December 18, 2027 celebration in Tagaytay City. Every screen here comes from the working demo.</p>
            <DemoButton />
          </div>
          <DemoStrip />
        </section>

        <section id="guest_pages" className="lp-section lp-wrap" aria-labelledby="guest_pages-title">
          <div className="lp-mosaic">
            <div className="lp-tile lp-m-title" data-reveal-group>
              <div data-reveal="rise"><Heading id="guest_pages">Every detail in one place.</Heading></div>
              <p data-reveal="rise" data-reveal-delay="80">Guests can open one link and see the date, your story and a live countdown.</p>
            </div>
            <div className="lp-m-photo lp-m-suit">
              <Image src="/landing/guest-suit.webp" alt="Dark wedding suit with a cream rose pinned to the lapel" fill sizes="(min-width: 1100px) 440px, 95vw" />
            </div>
            <div className="lp-tile lp-m-map" data-reveal-group>
              <div className="lp-m-text">
                <h3 className="lp-h3" data-reveal="rise">Know where to go</h3>
                <p data-reveal="rise" data-reveal-delay="80">Open the map or add the ceremony and reception to a calendar.</p>
              </div>
              <div className="lp-media">
                <Image src="/landing/demo-map-calendar.webp" alt="Demo ceremony card with View location and Add to calendar buttons" width={1200} height={1500} sizes="320px" />
              </div>
            </div>
            <div className="lp-m-photo lp-m-hands">
              <Image src="/landing/guest-hands.webp" alt="Two people in wedding clothes holding hands" fill sizes="(min-width: 1100px) 460px, 95vw" />
            </div>
            <div className="lp-tile lp-m-expect" data-reveal-group>
              <div>
                <h3 className="lp-h3" data-reveal="rise">Know what to expect</h3>
                <p data-reveal="rise" data-reveal-delay="80">Venues and times, dress code, and common questions.</p>
              </div>
              <ul data-reveal="rise" data-reveal-delay="80">
                <li className="lp-label"><MapPin {...ICON} />Venues</li>
                <li className="lp-label"><Shirt {...ICON} />Dress code</li>
                <li className="lp-label"><CircleQuestionMark {...ICON} />FAQs</li>
              </ul>
            </div>
            <div className="lp-tile lp-m-people" data-reveal-group>
              <div>
                <h3 className="lp-h3" data-reveal="rise">See who is part of it</h3>
                <p data-reveal="rise" data-reveal-delay="80">Introduce your entourage and share a photo gallery.</p>
              </div>
              <div className="lp-media">
                <Image src="/landing/guest-bouquets.webp" alt="Three blush and cream bouquets held side by side" fill sizes="(min-width: 1100px) 430px, 95vw" />
              </div>
            </div>
          </div>
        </section>

        <section id="registry" className="lp-section lp-wrap" aria-labelledby="registry-title">
          <div className="lp-registry">
            <div className="lp-intro">
              <p className="lp-label lp-eyebrow">Gift registry</p>
              <Heading id="registry">Gifts, without the guesswork.</Heading>
              <p>List what you need for your new home, from an air fryer to a dinnerware set.</p>
            </div>
            <div className="lp-media lp-registry-wide" data-reveal-group>
              <Image src="/landing/demo-registry-wide.webp" alt="Demo gift list with an air fryer, bed sheet set, stand mixer, cordless vacuum, rice cooker and cookware set" width={1632} height={960} sizes="(min-width: 768px) 900px, 1px" data-reveal="frame" />
            </div>
            <div className="lp-media lp-registry-mobile" data-reveal-group>
              <Image src="/landing/demo-registry-mobile.webp" alt="Demo gift list on a phone with View item and Select this gift buttons" width={1168} height={1460} sizes="(min-width: 768px) 1px, 95vw" data-reveal="frame" />
            </div>
          </div>
          <ul className="lp-gift-features">
            {GIFT_FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="lp-tile">
                <Icon {...ICON} />
                <div>
                  <h3 className="lp-h3">{title}</h3>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section id="design" className="lp-section lp-wrap" aria-labelledby="design-title">
          <div className="lp-intro lp-center">
            <Heading id="design">Make it yours.</Heading>
            <p>Choose a palette, then open the demo to see it on every page.</p>
          </div>
          <PalettePicker />
          <div className="lp-palettes-end"><DemoButton /></div>
          <ul className="lp-edits">
            {EDITS.map((edit) => (
              <li key={edit.title}>
                <h3 className="lp-h3">{edit.title}</h3>
                <p>{edit.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="organizer" className="lp-section lp-wrap" aria-labelledby="organizer-title">
          <div className="lp-organizer">
            <div>
              <div className="lp-intro">
                <p className="lp-label lp-eyebrow">For couples and coordinators</p>
                <Heading id="organizer">Keep every reply in one list.</Heading>
                <p>Sign in to manage the guest list, gifts and website.</p>
              </div>
              <ul className="lp-tasks">
                {ORGANIZER_TASKS.map(({ icon: Icon, text }) => (
                  <li key={text}><Icon {...ICON} />{text}</li>
                ))}
              </ul>
              <table className="lp-guests">
                <caption className="lp-label">Sample guest list</caption>
                <thead>
                  <tr><th scope="col">Guest</th><th scope="col" className="lp-guest-invite">Invite</th><th scope="col">Reply</th></tr>
                </thead>
                <tbody data-reveal-group>
                  {SAMPLE_GUESTS.map(([name, invite, reply], i) => (
                    <tr key={name}>
                      <th scope="row">
                        <div data-reveal="sequence-y" data-reveal-delay={i * 60}>
                          {name}<span className="lp-guest-invite-inline">Invite {invite.toLowerCase()}</span>
                        </div>
                      </th>
                      <td className="lp-guest-invite"><div data-reveal="sequence-y" data-reveal-delay={i * 60}>{invite}</div></td>
                      <td data-reply={reply}><div data-reveal="sequence-y" data-reveal-delay={i * 60}>{reply}</div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="lp-organizer-media">
              <div className="lp-media">
                <Image src="/landing/organizer-hall.webp" alt="Reception hall with long tables and warm lights under a timber roof" width={970} height={679} sizes="(min-width: 900px) 660px, 95vw" />
              </div>
              <ul>
                {THUMBNAILS.map((photo) => (
                  <li key={photo.src} className="lp-media">
                    <Image src={photo.src} alt={photo.alt} width={816} height={680} sizes="(min-width: 900px) 160px, 30vw" />
                  </li>
                ))}
              </ul>
              <p>Save changes as a draft, preview them, then publish when you are ready.</p>
            </div>
          </div>
        </section>

        <section id="questions" className="lp-section lp-wrap" aria-labelledby="questions-title">
          <div className="lp-intro lp-center">
            <Heading id="questions">Before you try it.</Heading>
          </div>
          <div className="lp-questions">
            {QUESTIONS.map(({ q, a }, i) => (
              <details key={q} open={i === 0}>
                <summary>
                  <h3 className="lp-h3">{q}</h3>
                  <Plus {...ICON} className="lp-q-closed" />
                  <Minus {...ICON} className="lp-q-open" />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>

        <section id="inquire" className="lp-section lp-wrap" aria-labelledby="inquire-title">
          <div className="lp-inquire">
            <div>
              <div className="lp-intro" data-reveal="rise">
                <p className="lp-label lp-eyebrow">Inquiries</p>
                <Heading id="inquire">Want this for your wedding?</Heading>
                <p>Tell us your date and what you need. We will reply by email.</p>
              </div>
              {CONTACT_LINKS.length > 0 && (
                <ul className="lp-contact">
                  {CONTACT_LINKS.map(({ icon: Icon, label, value, href }) => (
                    <li key={label}>
                      <a href={href}><Icon {...ICON} /><span><span className="lp-small">{label}</span>{value}</span></a>
                    </li>
                  ))}
                </ul>
              )}
              {contactIsSample && <p className="lp-small lp-contact-note">Sample contact details, shown on this computer only. Enter the real ones in contact.ts.</p>}
            </div>
            <InquiryForm />
          </div>
        </section>
      </main>

      <div id="landing-end" className="lp-end landing-dark">
        <section className="lp-closing lp-wrap" aria-labelledby="closing-title">
          <div data-reveal="rise">
            <h2 id="closing-title" className="lp-h1">
              <span>Open </span><span>the </span><span>invitation.</span>
            </h2>
            <p>See the wedding website as your guests would.</p>
            <div className="lp-closing-actions">
              <DemoButton />
              <a href="#inquire" className="lp-btn lp-btn-secondary">
                Send an inquiry<ArrowRight aria-hidden size={20} strokeWidth={1.5} />
              </a>
            </div>
          </div>
        </section>
        <footer className="lp-footer lp-wrap">
          <div className="lp-footer-brand">
            <p className="lp-h3">Wedding RSVP</p>
            <p>A wedding website with RSVP built in.</p>
            <p>Miguel and Isabel are a made-up couple. Their names, date and venues are sample details.</p>
          </div>
          <nav aria-label="Footer">
            {FOOTER_LINKS.map((column) => (
              <ul key={column[0][0]}>
                {column.map(([label, href]) => (
                  <li key={href}>
                    <Link href={href}>{label}<ArrowRight aria-hidden size={18} strokeWidth={1.5} /></Link>
                  </li>
                ))}
              </ul>
            ))}
          </nav>
          <p className="lp-footer-credit">
            Powered by <a href="https://triqova.com" target="_blank" rel="noopener">Triqova</a>
          </p>
        </footer>
      </div>
      <LandingBehavior />
    </div>
  );
}
