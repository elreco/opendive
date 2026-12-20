import type { Timer } from './model';
export function remaining(end: number, now = Date.now()) {
  return Math.max(0, Math.ceil((end - now) / 1000));
}
export function clock(seconds: number) {
  const padded = (n: number) => String(n).padStart(2, '0');
  return padded(Math.floor(seconds / 60)) + ':' + padded(seconds % 60);
}
export function begin(minutes: number, rest = false, name = '', now = Date.now()): Timer {
  const total = Math.max(1, Math.min(120, Math.round(minutes) || 25)) * 60;
  return { total, left: total, due: now + total * 1000, name, rest };
}
export function seconds(timer: Timer, now = Date.now()) {
  return timer.due ? Math.min(timer.total, remaining(timer.due, now)) : timer.left;
}
export function togglePause(timer: Timer, now = Date.now()): Timer {
  const left = seconds(timer, now);
  return { ...timer, left, due: timer.due ? 0 : now + left * 1000 };
}
