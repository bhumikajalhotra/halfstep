import type { ReplyPreference } from '../types';

export const LANGUAGE_OPTIONS = [
  { value: 'English', label: 'English' },
  { value: 'Hindi', label: 'हिन्दी' },
  { value: 'Kannada', label: 'ಕನ್ನಡ' },
  { value: 'Tamil', label: 'தமிழ்' },
  { value: 'Telugu', label: 'తెలుగు' },
  { value: 'Marathi', label: 'मराठी' },
  { value: 'Bengali', label: 'বাংলা' },
  { value: 'Urdu', label: 'اردو' },
  { value: 'Hinglish', label: 'Hinglish' },
];

const STORAGE_KEY = 'halfstep-reply-language-v1';

const SCRIPT_MAP: Array<[RegExp, string]> = [
  [/[\u0900-\u097F]/, 'Hindi'],
  [/[\u0C80-\u0CFF]/, 'Kannada'],
  [/[\u0B80-\u0BFF]/, 'Tamil'],
  [/[\u0C00-\u0C7F]/, 'Telugu'],
  [/[\u0980-\u09FF]/, 'Bengali'],
  [/[\u0600-\u06FF]/, 'Urdu'],
];

const HINGLISH_MARKERS =
  /\b(hai|hain|kya|kaise|mera|meri|mujhe|kar|karo|karna|nahi|nhi|ka|ki|ko|se|mein|main|tha|thi|raha|rahi|hoga|hogi|chahiye|samajh|matlab|kyunki|lekin|phir|abhi|bhi|toh|yaar|bhai|dekh|dekho|lagta|lagti|hota|hoti)\b/i;

const BROWSER_MAP: Record<string, string> = {
  en: 'English',
  hi: 'Hindi',
  kn: 'Kannada',
  ta: 'Tamil',
  te: 'Telugu',
  mr: 'Marathi',
  bn: 'Bengali',
  ur: 'Urdu',
};

export function detectScriptLanguage(text: string): string | null {
  for (const [pattern, language] of SCRIPT_MAP) {
    if (pattern.test(text)) return language;
  }

  if (HINGLISH_MARKERS.test(text)) return 'Hinglish';
  if (/[A-Za-z]{2,}/.test(text)) return 'English';
  return null;
}

export function browserLanguage(): string {
  if (typeof navigator === 'undefined') return 'English';
  const base = (navigator.language || 'en').toLowerCase().split('-')[0];
  return BROWSER_MAP[base] || 'English';
}

export function resolveReplyLanguage({
  preference,
  text,
  lastLanguage,
  freshSession,
}: {
  preference: ReplyPreference;
  text: string;
  lastLanguage: string;
  freshSession: boolean;
}): string {
  if (preference.mode === 'explicit') {
    return preference.custom?.trim() || preference.language || 'English';
  }

  const detected = detectScriptLanguage(text);
  if (detected) return detected;
  if (lastLanguage) return lastLanguage;
  if (freshSession) return browserLanguage();
  return 'English';
}

export function loadReplyPreference(): ReplyPreference {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { mode: 'auto', language: 'Auto' };
    const parsed = JSON.parse(raw) as ReplyPreference;
    if (parsed?.mode === 'explicit' || parsed?.mode === 'auto') return parsed;
  } catch {
    /* ignore corrupted preference */
  }
  return { mode: 'auto', language: 'Auto' };
}

export function saveReplyPreference(preference: ReplyPreference) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(preference));
  } catch {
    /* private mode */
  }
}

export function languageLabel(preference: ReplyPreference): string {
  if (preference.mode === 'auto') return 'Auto';
  if (preference.custom?.trim()) return preference.custom.trim();
  return LANGUAGE_OPTIONS.find((option) => option.value === preference.language)?.label ?? preference.language;
}
