// "2026-10-03..." -> "Oct 3, 2026". Reads only the date part so time zones never shift the day.
export function fmtDay(s: string, withYear = true) {
  const d = new Date(s.slice(0, 10) + "T00:00:00");
  if (Number.isNaN(d.getTime())) return s.slice(0, 10);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(withYear ? { year: "numeric" } : {}),
  });
}

export function fmtRange(start: string, end: string) {
  const sameYear = start.slice(0, 4) === end.slice(0, 4);
  return `${fmtDay(start, !sameYear)} – ${fmtDay(end)}`;
}

export function money(n: number) {
  return `$${Number.isInteger(n) ? n : n.toFixed(2)}`;
}
