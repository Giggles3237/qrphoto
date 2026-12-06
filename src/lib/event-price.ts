export const EVENT_PRICE_CENTS = 4900;
export const EVENT_CURRENCY = "usd";

const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: EVENT_CURRENCY,
});

export const EVENT_PRICE = dollars.format(EVENT_PRICE_CENTS / 100);
export const COMP_EVENT_PROMOTION = "private_comp";
export const HOLIDAY_CODE = "HOLIDAY20";
export const HOLIDAY_PRICE_CENTS = Math.round(EVENT_PRICE_CENTS * 0.8);
export const HOLIDAY_PRICE = dollars.format(HOLIDAY_PRICE_CENTS / 100);

// Midnight after December 31 in New York.
const holidayEndsAt = Date.parse("2027-01-01T00:00:00-05:00");

export function holidayOfferIsActive(now = Date.now()) {
  return now < holidayEndsAt;
}

export function checkoutPriceInCents(code: string, now = Date.now()) {
  if (!code) return EVENT_PRICE_CENTS;
  return code === HOLIDAY_CODE && holidayOfferIsActive(now) ? HOLIDAY_PRICE_CENTS : null;
}

export function expectedPaidAmount(promotion: string | undefined) {
  if (promotion === undefined) return EVENT_PRICE_CENTS;
  return promotion === HOLIDAY_CODE ? HOLIDAY_PRICE_CENTS : null;
}
