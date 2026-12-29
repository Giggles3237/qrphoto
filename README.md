# QRPhoto

Event photo sharing for weddings, celebrations, and company events.

## Website

Production: https://qrphoto.laskocreative.com

`src/lib/site.ts` is the source of truth for the public address. Generated event QR codes, copied dashboard event links, and homepage metadata use this address, including when the dashboard is opened on another hostname. Local development still runs at http://localhost:3000; generated event links intentionally point to production.

## Local development

1. Copy `.env.example` to `.env.local` and fill in the Supabase and Cloudflare R2 values.
2. Run `npm install`, then `npm run dev`.
3. Open http://localhost:3000.

Run `npm run build` to check the production build.

## Homepage

The public homepage offers a local-only guest preview at `/demo`. Its printed sample code always opens the production demo. The designer at `/design` saves a single browser-local draft between steps. Drafts expire on read after seven days. The date is part of the greeting so hosts can scan their code before the event. No access tokens, uploaded files, passcodes or payment details belong in the draft.

When checkout is configured, the preview leads into the existing host login and Stripe flow. Otherwise the final action opens email. After payment, the host reviews the prefilled form and publishes. The QR & print tab creates seven PNGs and a readme in a ZIP locally. Digital invitations should be sent with the event URL so recipients can open them on the same phone.

### Release checks

- Verify hosting permits commercial use. Confirm the production hostname, Stripe origin and authentication redirects agree. Preserve existing printed URLs during any domain change.
- Test signup, returning login, checkout cancellation, webhook delay, successful return, reload, publishing once and discarding the draft. Test a second browser with no draft. Use test credentials only.
- Print a table card and test on iOS and Android. Verify guest access with and without a passcode, gallery off and on, interrupted upload retry, and host ZIP export.
- Confirm support ownership, hosting window, deletion process, refunds and customer terms before promoting the service. Configure availability checks for the public site and monitor failed checkout webhooks and uploads.

## Custom domain setup

Attach `qrphoto.laskocreative.com` to this project's Production environment in Vercel. DNS for `laskocreative.com` is managed in Netlify; use the CNAME value provided by Vercel for the `qrphoto` record.

For Google sign-in, configure Supabase Authentication URL settings with `https://qrphoto.laskocreative.com` as the Site URL and allow `https://qrphoto.laskocreative.com/api/auth/callback` as a redirect URL. Existing printed QR codes still contain their original address; download new codes to print the new address.

## Password recovery

In Supabase Authentication, add `https://qrphoto.laskocreative.com/reset-password` to the allowed redirect URLs. Set the **Reset Password** email template's link to the following, with email-provider click tracking disabled:

```html
<a href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}">Reset your QRPhoto password</a>
```

Configure a custom SMTP sender before inviting customers. Test that a reset email arrives in an external inbox, opens on a second device, accepts a matching new password, and allows the host to sign in again. Verify that reusing the email link asks the host to request a new one.

## Paid events

QRPhoto sells one event for $49.00 USD using Stripe Checkout. The signed webhook grants one event purchase per completed Checkout Session, and event creation consumes it in the same database transaction as the event insert.

1. Apply the base schema for a fresh environment, then apply `migrations/001-paid-events.sql`. Coordinate the migration with deployment because it replaces the former shared access policies. For an existing installation, set the approved operators’ Supabase Auth UUIDs in the commented `SET LOCAL` line of your deployment copy. Keep it immediately after `BEGIN` and execute the entire script in one SQL editor run. The migration grants operator access in the same transaction and rolls back if an existing installation has no operator IDs or a supplied ID does not exist. That grants access to existing ownerless events and lets the operator create events without checkout. Other hosts see only their own events.
2. Leave `QRPHOTO_CHECKOUT_ENABLED` unset or `false` during the production migration and deployment. The homepage and checkout action keep new payments off even when Stripe keys already exist. Before enabling payments, verify existing host access and QR flows, and check that the live Stripe keys and webhook belong to the intended account. Set `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` in the server environment. Register `/api/stripe/webhook` in Stripe for `checkout.session.completed` and `checkout.session.async_payment_succeeded`. Use test-mode keys, a separate Supabase project and R2 bucket, and set `STRIPE_CHECKOUT_ORIGIN` to the test deployment’s URL. Leave that origin unset in production. To start accepting new payments, set `QRPHOTO_CHECKOUT_ENABLED=true` in the intended environment and redeploy. The webhook remains available to settle payments already in flight when checkout is switched off.
3. Enable host email signup and confirmations in Supabase, with custom SMTP and an allowed redirect for the auth callback (including `?next=/admin/events/new`). Configure the recovery flow described above.
4. In Stripe test mode, create a host account, pay, create the event, verify a second host cannot manage it, and test guest QR uploads, gallery access, and host downloads. Verify cancellation and webhook replay, and confirm that a second event needs another purchase.
5. Set the refund and gallery retention policies before live checkout. Refunds and disputes need manual reconciliation in this version. Review sales tax handling before enabling production payments. Production settings and live Stripe credentials are managed outside this repository.

### Private complimentary event

Create a Stripe coupon for 100% off a one-time order, then create a promotion code with a single redemption and an expiration date. Use a random code you only share with the intended user. Set the promotion-code object's `promo_…` ID as `QRPHOTO_COMP_PROMOTION_ID` in the matching Vercel environment and redeploy. Enter the private code in QRPhoto, then complete the $0 Stripe order. The Stripe webhook grants one event to that signed-in host. Remove the setting after the test if you no longer need it.
