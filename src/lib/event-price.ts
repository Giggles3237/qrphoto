export const EVENT_PRICE_CENTS = 4900;
export const EVENT_CURRENCY = "usd";
export const EVENT_PRICE = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: EVENT_CURRENCY,
}).format(EVENT_PRICE_CENTS / 100);
