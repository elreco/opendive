export function remaining(end: number, now = Date.now()) {
  return Math.max(0, Math.ceil((end - now) / 1000));
}

export function clock(seconds: number) {
  const padded = (n: number) => String(n).padStart(2, '0');
  return padded(Math.floor(seconds / 60)) + ':' + padded(seconds % 60);
}
