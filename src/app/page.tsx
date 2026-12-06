import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight, Camera, Check, Download, Heart, Images, LockKeyhole, MessageCircle, QrCode, ScanLine } from "lucide-react";
import QRCode from "qrcode";
import { CONTACT_EMAIL, CONTACT_URL, SITE_URL } from "@/lib/site";
import { EVENT_PRICE, HOLIDAY_CODE, HOLIDAY_PRICE, holidayOfferIsActive } from "@/lib/event-price";
import { checkoutIsConfigured } from "@/lib/stripe";
import styles from "./home.module.css";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "QRPhoto | Every guest. Every angle. Every memory.",
  description: "Bring your event photos together with one QR code. Guests scan, upload, and share memories without downloading an app or creating an account.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "QRPhoto | Every guest. Every angle. Every memory.",
    description: "One QR code. All your favorite moments. Simple photo sharing for weddings, celebrations, and company events.",
    url: SITE_URL,
    type: "website",
    images: [{ url: "/marketing/celebration.jpg", alt: "A wedding celebration" }],
  },
};

const steps = [
  { number: "01", icon: QrCode, title: "Tell us what you’re planning.", text: "Email us to discuss your event, the experience you have in mind, and how QRPhoto can bring your guests’ memories together." },
  { number: "02", icon: ScanLine, title: "Let everyone join in.", text: "Guests scan with their phone camera and upload their photos. No app to download. No guest account to create." },
  { number: "03", icon: Images, title: "Keep the whole story.", text: "Bring the photos together in your event gallery, then download your favorites to enjoy long after the last goodbye." },
];

const questions = [
  { question: "How do I get started?", answer: "Email us with your event type, date, and any questions. We’ll discuss what you need and help you plan your QRPhoto experience." },
  { question: "Do my guests need an app or an account?", answer: "No. Guests scan your event’s QR code with their phone camera, open the link, and upload from their browser. If you’ve protected your event with a passcode, they’ll enter that first." },
  { question: "Can I choose who sees the photos?", answer: "Yes. You can make an event unlisted or protect it with a passcode. You also choose whether to enable the guest gallery and when to allow uploads." },
  { question: "Can I make the event page match my celebration?", answer: "Yes. Customize your event’s logo, background, colors, fonts, and welcome text from the host dashboard." },
  { question: "How do I save the photos after the event?", answer: "Sign in to the host dashboard to view your event’s uploads. Download individual photos, a selection, or all ready photos as ZIP files." },
];

export default async function HomePage() {
  const paidCheckout = checkoutIsConfigured();
  const holiday = paidCheckout && holidayOfferIsActive();
  const actionHref = paidCheckout ? "/new" : CONTACT_URL;
  const actionLabel = paidCheckout ? `Create an event · ${EVENT_PRICE}` : "Discuss your event";
  // The sample code opens the homepage rather than an event that does not exist.
  const qrCode = await QRCode.toDataURL(SITE_URL, {
    width: 180, margin: 1, errorCorrectionLevel: "M",
    color: { dark: "#214b3d", light: "#ffffff" },
  });

  return (
    <div className={styles.home}>
      <a className={styles.skipLink} href="#main">Skip to content</a>
      <header className={styles.header}>
        <Link href="/" className={styles.logo} aria-label="QRPhoto home"><span className={styles.logoIcon}><Camera size={22} strokeWidth={1.8} /></span>QRPhoto<span className={styles.logoDot}>.</span></Link>
        <nav className={styles.nav} aria-label="Main navigation">
          <a className={styles.sectionLink} href="#how-it-works">How it works</a>
          <a className={styles.sectionLink} href="#made-for-you">The details</a>
          <Link href="/login" className={styles.signIn}>Host sign in <ArrowRight size={15} aria-hidden="true" /></Link>
        </nav>
      </header>
      <main id="main">
        <section className={styles.hero} aria-labelledby="hero-title">
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}><span /> GOOD TIMES. ALL TOGETHER.</p>
            <h1 id="hero-title">Your people.<br />Their perspective.<br /><em>One beautiful album.</em></h1>
            <p className={styles.intro}>The big moments. The little ones you missed. Bring everyone’s event photos together with a simple QR code.</p>
            <div className={styles.heroActions}>
              <a href={actionHref} className={styles.primaryButton}>{actionLabel} <ArrowRight size={18} aria-hidden="true" /></a>
              <a href="#how-it-works" className={styles.textButton}>See how it works <ArrowDown size={16} aria-hidden="true" /></a>
            </div>
            {holiday && <p className={styles.holidayOffer}><strong>Holiday offer</strong> Get one event for {HOLIDAY_PRICE} with <strong>{HOLIDAY_CODE}</strong> through December 31.</p>}
            <p className={styles.guestNote}><Check size={16} aria-hidden="true" /> No app or guest account needed. Just scan &amp; share.</p>
          </div>
          <div className={styles.heroVisual} aria-label="Illustration of a shared event album">
            <span className={styles.visualRing} aria-hidden="true" />
            <div className={styles.photoMain}>
              <Image src="/marketing/celebration.jpg" alt="Guests celebrating a wedding beneath hanging lights" fill priority sizes="(max-width: 700px) 72vw, 390px" />
              <div className={styles.photoCaption}><span>A DAY TO REMEMBER</span><Heart size={17} aria-hidden="true" /><strong>Better, together.</strong></div>
            </div>
            <div className={styles.photoSmall}><Image src="/marketing/table.jpg" alt="A celebration table set for guests" fill sizes="180px" /><span>the little details</span></div>
            <div className={styles.sharedBadge}><span><Check size={16} aria-hidden="true" /></span>Another memory, shared.</div>
            <div className={styles.qrCard}>
              <Image src={qrCode} alt="Sample QR code linking to the QRPhoto homepage" width={100} height={100} unoptimized />
              <span>Scan. Share. Smile.</span><small>HOMEPAGE QR PREVIEW</small>
            </div>
            <p className={styles.handwritten}>from their camera<br />to your memories <Heart size={17} aria-hidden="true" /></p>
          </div>
        </section>
        <div className={styles.occasions}><span>A PLACE FOR EVERY PERSPECTIVE</span><p>Weddings <i>✳</i> Family celebrations <i>✳</i> Company events <i>✳</i> Just-because gatherings</p></div>
        <section className={styles.section} id="how-it-works" aria-labelledby="how-title">
          <div className={styles.sectionHeading}><p className={styles.eyebrow}>LESS CHASING PHOTOS. MORE MAKING MEMORIES.</p><h2 id="how-title">A little code.<br /><em>A whole lot of connection.</em></h2><p>Skip the scattered group texts and “send me that photo.”<br />Give every memory a place to land.</p></div>
          <div className={styles.steps}>{steps.map(({ number, icon: Icon, title, text }) => <article key={number} className={styles.step}><div className={styles.stepTop}><Icon size={28} strokeWidth={1.5} aria-hidden="true" /><span>{number}</span></div><h3>{paidCheckout && number === "01" ? "Create your event." : title}</h3><p>{paidCheckout && number === "01" ? "Sign in, pay once, and customize your event page and QR code." : text}</p></article>)}</div>
        </section>
        <section className={styles.details} id="made-for-you" aria-labelledby="details-title">
          <div className={styles.detailsVisual}>
            <Image src="/marketing/together.jpg" alt="Family spending time together outdoors" fill sizes="(max-width: 700px) 90vw, 520px" />
            <div className={styles.memoryNote}><Heart size={22} strokeWidth={1.5} aria-hidden="true" /><p>The photos you didn’t take.<br /><em>The memories you’ll be glad you have.</em></p></div>
          </div>
          <div className={styles.detailsCopy}><p className={styles.eyebrow}>YOUR EVENT, YOUR WAY</p><h2 id="details-title">Thoughtful details.<br /><em>Effortless sharing.</em></h2><p className={styles.detailsIntro}>Make a space that feels like your event, with the controls you need behind the scenes.</p>
            <ul className={styles.features}>
              <li><Camera aria-hidden="true" /><div><h3>A look that feels like you</h3><p>Your logo, colors, background, and welcome message.</p></div></li>
              <li><LockKeyhole aria-hidden="true" /><div><h3>You’re in control</h3><p>Choose an unlisted or passcode-protected event and turn uploads or the guest gallery on when you’re ready.</p></div></li>
              <li><MessageCircle aria-hidden="true" /><div><h3>More than a snapshot</h3><p>Enable a guest book so guests can leave a message alongside the memories.</p></div></li>
              <li><Download aria-hidden="true" /><div><h3>Yours to keep</h3><p>Download individual photos or gather them into a ZIP from your dashboard.</p></div></li>
            </ul>
          </div>
        </section>
        <section className={`${styles.section} ${styles.faq}`} aria-labelledby="faq-title"><div><p className={styles.eyebrow}>A FEW GOOD QUESTIONS</p><h2 id="faq-title">Glad you asked.</h2><p>Simple for your guests.<br />A little more detail for you.</p></div><div className={styles.questions}>{questions.map(({ question, answer }) => <details key={question}><summary>{question}<span aria-hidden="true">+</span></summary><p>{paidCheckout && question === "How do I get started?" ? `Sign in and pay ${holiday ? HOLIDAY_PRICE + " with " + HOLIDAY_CODE : EVENT_PRICE} for one event. Then set up your event and share your QR code.` : answer}</p></details>)}</div></section>
        <section className={styles.finalCta} aria-labelledby="cta-title"><p className={styles.eyebrow}>LET’S TALK ABOUT YOUR EVENT.</p><h2 id="cta-title">Make room for <em>every memory.</em></h2><p>{paidCheckout ? "Set up your event and get a QR code your guests can scan to share their photos." : "Tell us what you’re planning. We’ll discuss how QRPhoto can fit your event."}</p><a href={actionHref} className={styles.lightButton}>{actionLabel} <ArrowRight size={18} aria-hidden="true" /></a><small>Questions? Email <a href={CONTACT_URL}>{CONTACT_EMAIL}</a>.</small><small>Already have an event? <Link href="/admin/dashboard">Open your dashboard</Link></small></section>
      </main>
      <footer className={styles.footer}><Link href="/" className={styles.logo}><Camera size={20} aria-hidden="true" />QRPhoto<span className={styles.logoDot}>.</span></Link><p>A little closer, one photo at a time.</p><span>By Lasko Creative</span></footer>
    </div>
  );
}
