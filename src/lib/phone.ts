/**
 * A Nepal mobile number: 10 digits starting with 98 or 97, with or without
 * 977 / +977 in front. Spaces and dashes anywhere are ignored. The backend's
 * `valid_phone` lead filter uses the same rule.
 */
const NEPAL_MOBILE = /^(\+?977)?9[78]\d{8}$/;

export function isValidNepalMobile(phone: string | null | undefined): boolean {
  if (!phone) return false;
  return NEPAL_MOBILE.test(phone.replace(/[\s-]/g, ""));
}

/** `tel:` link for the device dialer — keep digits and a leading +. */
export function telHref(phone: string | null | undefined): string {
  if (!phone) return "#";
  return `tel:${phone.replace(/[^0-9+]/g, "")}`;
}

/** wa.me link — bare 10-digit Nepal mobiles get the 977 country code. */
export function whatsappHref(phone: string | null | undefined): string {
  if (!phone) return "#";
  let d = phone.replace(/[^0-9]/g, "");
  if (!d.startsWith("977") && d.length === 10) d = `977${d}`;
  return `https://wa.me/${d}`;
}
