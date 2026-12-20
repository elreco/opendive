export type Scene = 'sunset' | 'night' | 'dawn';
export type Mood = 'idle' | 'happy' | 'think' | 'focus' | 'done' | 'talk' | 'listen' | 'sleep';
export type Page = 'home' | 'tasks' | 'focus' | 'live' | 'settings' | 'chat' | 'tools';
export type Folder = 'documents' | 'downloads' | 'desktop' | 'pictures';
export type Turn = { user: string; reply: string; image: boolean; voice: boolean };
export type Task = { id: number; text: string; done: boolean };
export type Timer = { total: number; due: number; left: number; rest: boolean; name: string };
export type Preferences = {
  fr: boolean;
  nick: string;
  scene: Scene | 'auto';
  color: 'peach' | 'mint' | 'lilac';
  tone: 'direct' | 'warm' | 'playful';
  pin: boolean;
  motion: boolean;
  chime: boolean;
  remember: boolean;
  read: boolean;
};
export type LocalData = {
  prefs: Preferences;
  tasks: Task[];
  timer: Timer | null;
  minutes: number;
  day: string;
  sessions: number;
  history: Turn[];
};
export const keyName = 'opendive.ghost.v2';
export const taskLimit = 60;
export const historyLimit = 24;
export type Translate = (fr: string, en: string) => string;
export function dayOf(date: Date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-');
}
export function todayScene(theme: Preferences['scene'], date: Date): Scene {
  if (theme !== 'auto') return theme;
  const h = date.getHours();
  return h >= 20 || h < 6 ? 'night' : h < 16 ? 'dawn' : 'sunset';
}
export function blank(fr: boolean, date = new Date()): LocalData {
  return {
    prefs: {
      fr,
      nick: '',
      scene: 'sunset',
      color: 'peach',
      tone: 'warm',
      pin: true,
      motion: true,
      chime: true,
      remember: false,
      read: false,
    },
    tasks: [],
    timer: null,
    minutes: 25,
    day: dayOf(date),
    sessions: 0,
    history: [],
  };
}
const integer = (n: unknown, min: number, max: number): n is number =>
  typeof n === 'number' && Number.isSafeInteger(n) && n >= min && n <= max;
const label = (n: unknown, length: number): n is string => typeof n === 'string' && n.length <= length;

export function loadData(raw: string | null, fr: boolean, date = new Date()): LocalData {
  const clean = blank(fr, date);
  if (!raw) return clean;
  try {
    const data = JSON.parse(raw);
    const p = data?.prefs ?? {};
    for (const k of ['fr', 'pin', 'motion', 'chime', 'remember', 'read'] as const) {
      if (typeof p[k] === 'boolean') clean.prefs[k] = p[k];
    }
    if (label(p.nick, 24)) clean.prefs.nick = p.nick;
    if (['auto', 'sunset', 'night', 'dawn'].includes(p.scene)) clean.prefs.scene = p.scene;
    if (['peach', 'mint', 'lilac'].includes(p.color)) clean.prefs.color = p.color;
    if (['direct', 'warm', 'playful'].includes(p.tone)) clean.prefs.tone = p.tone;
    if (integer(data.minutes, 1, 120)) clean.minutes = data.minutes;
    if (data.day === clean.day && integer(data.sessions, 0, 1440)) clean.sessions = data.sessions;
    if (Array.isArray(data.tasks)) {
      for (const row of data.tasks.slice(0, taskLimit)) {
        if (label(row?.text, 180) && row.text.trim())
          clean.tasks.push({ id: clean.tasks.length + 1, text: row.text, done: row.done === true });
      }
    }
    const timer = data.timer;
    if (
      timer &&
      integer(timer.total, 60, 7200) &&
      integer(timer.left, 1, timer.total) &&
      integer(timer.due, 0, date.getTime() + timer.total * 1000) &&
      typeof timer.rest === 'boolean' &&
      label(timer.name, 180)
    ) {
      clean.timer = {
        total: timer.total,
        due: timer.due,
        left: timer.left,
        rest: timer.rest,
        name: timer.name,
      };
    }
    if (clean.prefs.remember && Array.isArray(data.history)) {
      for (const m of data.history.slice(-historyLimit)) {
        if (label(m?.user, 2000) && label(m.reply, 24000))
          clean.history.push({
            user: m.user,
            reply: m.reply,
            voice: m.voice === true,
            image: m.image === true,
          });
      }
    }
  } catch {
    return blank(fr, date);
  }
  return clean;
}

// Keep chat text opt-in. Never store recordings, images or credentials.
export function serialize(data: LocalData) {
  const history = data.prefs.remember
    ? data.history.slice(-historyLimit).map((m) => ({
        user: m.user,
        reply: m.reply,
        image: !!m.image,
        voice: !!m.voice,
      }))
    : [];
  return JSON.stringify({ ...data, history });
}

export function recent(history: Turn[]) {
  if (!history.length) return '';
  const turns = history.slice(-4).map((m) => ({ user: m.user, ghost: m.reply.slice(0, 1100) }));
  while (JSON.stringify(turns).length > 7900) turns.shift();
  return turns.length ? JSON.stringify(turns) : '';
}

type LocalCommand =
  | { type: 'start'; minutes: number }
  | { type: 'task'; text: string }
  | { type: 'open'; folder: Folder }
  | { type: 'help' };
export function recognize(raw: string): LocalCommand | null {
  const input = raw.trim().replace(/^[/]/, '');
  const match = input.match(
    /^(?:focus|timer|minuteur|concentration)\s+(\d{1,3})(?:\s*(?:min(?:ute)?s?|m))?$/i,
  );
  if (match && integer(+match[1], 1, 120)) return { type: 'start', minutes: +match[1] };
  const task = input.match(/^(?:note|task|t[âa]che|todo)(?:\s*:\s*|\s+)(.{1,180})$/i);
  if (task && task[1].trim()) return { type: 'task', text: task[1].trim() };
  const folder = input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .match(
      /^(?:ouvrir|ouvre|open)\s+(?:(?:les|le|mes|my|the)\s+)?(downloads|telechargements|documents|desktop|bureau|pictures|images)$/,
    );
  if (folder) {
    const map: Record<string, Folder> = {
      telechargements: 'downloads',
      bureau: 'desktop',
      images: 'pictures',
    };
    return { type: 'open', folder: map[folder[1]] ?? (folder[1] as Folder) };
  }
  if (/^(?:aide|help)$/i.test(input)) return { type: 'help' };
  return null;
}
