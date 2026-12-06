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

The public homepage introduces the service and invites visitors to email chris@laskocreative.com to discuss their event. The contact buttons open the visitor’s email app with a prefilled subject and event questions; visitors review and send the email themselves. The contact address and link are configured in `src/lib/site.ts`. Existing hosts can still sign in and open their dashboard. Guests continue to access their event through `/e/[slug]`. Example homepage photography is stored locally in `public/marketing` (Unsplash); the sample QR code links to the homepage.

## Custom domain setup

Attach `qrphoto.laskocreative.com` to this project's Production environment in Vercel. DNS for `laskocreative.com` is managed in Netlify; use the CNAME value provided by Vercel for the `qrphoto` record.

For Google sign-in, configure Supabase Authentication URL settings with `https://qrphoto.laskocreative.com` as the Site URL and allow `https://qrphoto.laskocreative.com/api/auth/callback` as a redirect URL. Existing printed QR codes still contain their original address; download new codes to print the new address.

## Password recovery

In Supabase Authentication, add `https://qrphoto.laskocreative.com/reset-password` to the allowed redirect URLs. Set the **Reset Password** email template's link to the following, with email-provider click tracking disabled:

```html
<a href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}">Reset your QRPhoto password</a>
```

Configure a custom SMTP sender before inviting customers. Test that a reset email arrives in an external inbox, opens on a second device, accepts a matching new password, and allows the host to sign in again. Verify that reusing the email link asks the host to request a new one.
