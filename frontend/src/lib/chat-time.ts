const zone = "Asia/Ho_Chi_Minh";
const dayKey = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
const dayDiff = (value: Date, now: Date) => Math.round((Date.parse(dayKey(now)) - Date.parse(dayKey(value))) / 86400000);
const fullDate = (value: Date) => new Intl.DateTimeFormat("vi-VN", { timeZone: zone, day: "2-digit", month: "2-digit", year: "numeric" }).format(value);

/** Short relative time for list cards: "Vừa xong", "10 phút", "3 giờ", "Hôm qua", then dd/MM/yyyy. */
export function relativeTime(value: string | null, now = new Date()): string {
  if (!value) return "Chưa có tin nhắn";
  const date = new Date(value), minutes = Math.floor((now.getTime() - date.getTime()) / 60000);
  const days = dayDiff(date, now);
  if (days === 0) return minutes < 1 ? "Vừa xong" : minutes < 60 ? `${minutes} phút` : `${Math.floor(minutes / 60)} giờ`;
  return days === 1 ? "Hôm qua" : fullDate(date);
}
/** Full local date and time for title attributes and bubbles. */
export function fullDateTime(value: string | null): string {
  return value ? new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: zone }).format(new Date(value)) : "Chưa có tin nhắn";
}
export function timeOfDay(value: string): string {
  return new Intl.DateTimeFormat("vi-VN", { timeZone: zone, hour: "2-digit", minute: "2-digit" }).format(new Date(value));
}
/** Day separator label: "Hôm nay", "Hôm qua" or dd/MM/yyyy. */
export function dayLabel(value: string, now = new Date()): string {
  const date = new Date(value), days = dayDiff(date, now);
  return days === 0 ? "Hôm nay" : days === 1 ? "Hôm qua" : fullDate(date);
}
export const sameDay = (a: string, b: string) => dayKey(new Date(a)) === dayKey(new Date(b));
