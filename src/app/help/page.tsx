import { CONTACT_EMAIL } from "@/lib/site";
import { Wordmark } from "../wordmark";
import Link from "next/link";
import styles from "../home.module.css";
export default function Help() {
  return (
    <div className={styles.studio}>
      <header>
        <Wordmark />
        <Link href="/design">Design an event</Link>
      </header>
      <main>
        <h1>Host & guest help</h1>
        <h2>Before printing</h2>
        <p>
          Open your event’s QR & print tab and download the kit. Print a sample
          at the intended size. Scan it on a second phone, try a photo and
          confirm it appears in the host dashboard. Keep the white border around
          the code.
        </p>
        <h2>Who can see my photos?</h2>
        <p>
          On a real event, the host can access uploads. If the guest gallery is
          on, other visitors with access can view them too. An unlisted link can
          be forwarded. Hosts can add a passcode in event settings and share it
          separately. Only share photos you have permission to contribute.
        </p>
        <h2>What stays on this device?</h2>
        <p>
          The demo displays your selections locally. The designer saves event
          details in this browser between steps. Start over clears the draft.
          Return to the same browser after email verification and checkout.
        </p>
        <h2>Upload interrupted?</h2>
        <p>
          Keep the original on your phone. Check your connection and retry
          failed photos in smaller batches. Ask your host to check the upload
          window and file size limit.
        </p>
        <h2>After the event</h2>
        <p>
          Save your photos from Media as soon as possible. Keep a separate
          backup. Contact us before purchase if you need a particular hosting
          period.
        </p>
        <h2>Orders, refunds & photo removal</h2>
        <p>
          If payment is pending, check order status before trying another
          payment. For assistance, email the event link and a description of
          your request. For orders include the receipt number. Please leave out
          passwords, payment details and private photos.
        </p>
        <a className="underline" href={"mailto:" + CONTACT_EMAIL}>
          {CONTACT_EMAIL}
        </a>
      </main>
    </div>
  );
}
