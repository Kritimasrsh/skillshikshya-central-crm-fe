/** Call minute balances are kept in seconds. 29925 → "498 min 45 sec", 30000 → "500 min". */
export function minutesText(seconds: number | null | undefined): string {
  const total = Math.abs(Math.round(seconds ?? 0));
  const min = Math.floor(total / 60);
  const sec = total % 60;
  return sec ? `${min} min ${sec} sec` : `${min} min`;
}

/** 30000 → "+500 min", -75 → "−1 min 15 sec". */
export function signedMinutesText(seconds: number): string {
  return `${seconds < 0 ? "−" : "+"}${minutesText(seconds)}`;
}
