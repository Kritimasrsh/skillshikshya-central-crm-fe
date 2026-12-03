/** `tel:` link for the device dialer — keep digits and a leading +. */
export function telHref(phone: string | null | undefined): string {
  if (!phone) return "#";
  return `tel:${phone.replace(/[^0-9+]/g, "")}`;
}

/** wa.me link — a bare 10-digit number (no +) gets Nepal's 977 country code. */
export function whatsappHref(phone: string | null | undefined): string {
  if (!phone) return "#";
  let d = phone.replace(/[^0-9]/g, "");
  if (!phone.trim().startsWith("+") && !d.startsWith("977") && d.length === 10) d = `977${d}`;
  return `https://wa.me/${d}`;
}
