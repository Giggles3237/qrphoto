import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ScanLine, Images, Palette } from "lucide-react";
import { Wordmark } from "./wordmark";
import QRCode from "qrcode";
import { CONTACT_EMAIL, CONTACT_URL, SITE_URL } from "@/lib/site";
import {
  EVENT_PRICE,
  HOLIDAY_CODE,
  HOLIDAY_PRICE,
  holidayOfferIsActive,
} from "@/lib/event-price";
import { checkoutIsConfigured } from "@/lib/stripe";
import styles from "./home.module.css";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "QRPhoto | Every guest. Every angle. Every memory.",
  description:
    "Bring your event photos together with one QR code. Guests scan, upload, and share memories without downloading an app or creating an account.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "QRPhoto | Every guest. Every angle. Every memory.",
    description:
      "One QR code. All your favorite moments. Simple photo sharing for weddings, celebrations, and company events.",
    url: SITE_URL,
    type: "website",
    images: [
      { url: "/marketing/celebration.jpg", alt: "A wedding celebration" },
    ],
  },
};

const questions = [
  {
    question: "How do I get started?",
    answer:
      "Design your event for free, then sign in to purchase and publish it. Open QR & print in your dashboard for your signs.",
  },
  {
    question: "Do my guests need an app or an account?",
    answer:
      "No. Guests scan your event’s QR code with their phone camera, open the link, and upload from their browser. If you’ve protected your event with a passcode, they’ll enter that first.",
  },
  {
    question: "Can I choose who sees the photos?",
    answer:
      "Yes. You can make an event unlisted or protect it with a passcode. You also choose whether to enable the guest gallery and when to allow uploads.",
  },
  {
    question: "Can I make the event page match my celebration?",
    answer:
      "Yes. Customize your event’s logo, background, colors, fonts, and welcome text from the host dashboard.",
  },
  {
    question: "How do I save the photos after the event?",
    answer:
      "Sign in to the host dashboard to view your event’s uploads. Download individual photos, a selection, or all ready photos as ZIP files.",
  },
];

export default async function HomePage() {
  const paidCheckout = checkoutIsConfigured();
  const holiday = paidCheckout && holidayOfferIsActive();
  const qr = await QRCode.toDataURL(SITE_URL + "/demo", {
    width: 380,
    margin: 4,
  });
  return (
    <div className={styles.home}>
      <header>
        <Wordmark />
        <nav>
          <a href="#steps">How it works</a>
          <a href="#pricing">Pricing</a>
          <Link href="/help">Help</Link>
        </nav>
        <Link className={styles.login} href="/login">
          Host sign in
        </Link>
      </header>
      <main>
        <section className={styles.hero}>
          <div>
            <small>EVENT PHOTO SHARING</small>
            <h1>
              See the day
              <br />
              through <em>their</em>
              <br />
              eyes.
            </h1>
            <p>
              One QR code brings your guests’ photos together in a gallery you
              can keep. No app or guest account needed.
            </p>
            <div className={styles.actions}>
              <Link className={styles.cta} href="/design">
                Design my event <ArrowRight size={18} />
              </Link>
              <Link href="/demo">Try the demo</Link>
            </div>
            <div className="mt-5 text-sm">
              Free to design · {EVENT_PRICE} per event · No subscription
            </div>
          </div>
          <div className={styles.album}>
            <Image
              src="/marketing/celebration.jpg"
              alt="Newlyweds with a bouquet in golden sunlight"
              fill
              priority
              sizes="(max-width:760px) 92vw, 48vw"
            />
            <Link href="/demo">
              <em>Share your photos</em>
              <Image
                src={qr}
                width={148}
                height={148}
                alt="Scan to try the guest demo"
              />
              <small>SCAN TO TRY</small>
            </Link>
          </div>
        </section>
        <section id="steps" className={styles.steps}>
          <small>HOW IT WORKS</small>
          <h2>From their phones to your album.</h2>
          <div>
            {(
              [
                [
                  Palette,
                  "Make it yours",
                  "Choose one of 20 designs. Add your event name, date and a welcome message.",
                ],
                [
                  ScanLine,
                  "Put it on the table",
                  "Print matching signs or send a link. Guests scan and choose photos from their phones.",
                ],
                [
                  Images,
                  "Enjoy the outtakes",
                  "Keep the gallery for yourself or let guests browse. Download favorites or take home the whole ZIP.",
                ],
              ] as const
            ).map(([Icon, title, copy]) => (
              <article key={String(title)}>
                <Icon />
                <h3>{String(title)}</h3>
                <p>{String(copy)}</p>
              </article>
            ))}
          </div>
        </section>
        <section id="pricing" className={styles.price}>
          <div>
            <small>ONE EVENT · ONE PAYMENT</small>
            <h2>{EVENT_PRICE}</h2>
            <p>
              Includes a custom guest page, gallery controls, downloadable
              photos and seven matching print and digital formats.
            </p>
            {holiday && (
              <p>
                Use {HOLIDAY_CODE} by December 31, 2026 for {HOLIDAY_PRICE}.
              </p>
            )}
            <Link href="/design" className={styles.cta}>
              Start designing <ArrowRight size={18} />
            </Link>
          </div>
          <div>
            <Image
              src="/marketing/table.jpg"
              alt="Colorful reception table"
              fill
              sizes="45vw"
            />
          </div>
        </section>
        <section className={styles.faq}>
          <h2>Before the big day</h2>
          {questions.map((q) => (
            <details key={q.question}>
              <summary>{q.question}</summary>
              <p>{q.answer}</p>
            </details>
          ))}
        </section>
      </main>
      <footer>
        <Wordmark />
        <Link href="/help">Help & privacy</Link>
        <a href={CONTACT_URL}>{CONTACT_EMAIL}</a>
        <a href="https://laskocreative.com">By Lasko Creative</a>
      </footer>
    </div>
  );
}
