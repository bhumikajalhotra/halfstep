import { useEffect, useRef, useState } from 'react';
import { LANGUAGE_OPTIONS, languageLabel } from '../lib/language';
import type { ReplyPreference } from '../types';
import { ChevronDown, SearchIcon } from './icons';

interface LanguagePickerProps {
  preference: ReplyPreference;
  onChange: (preference: ReplyPreference) => void;
}

export function LanguagePicker({ preference, onChange }: LanguagePickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [otherMode, setOtherMode] = useState(false);
  const [custom, setCustom] = useState(preference.custom ?? '');
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      const timer = window.setTimeout(() => searchRef.current?.focus(), 30);
      return () => window.clearTimeout(timer);
    }
    setQuery('');
    setOtherMode(false);
    return undefined;
  }, [open]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const filtered = LANGUAGE_OPTIONS.filter((option) => {
    const needle = query.trim().toLowerCase();
    if (!needle) return true;
    return (
      option.label.toLowerCase().includes(needle) || option.value.toLowerCase().includes(needle)
    );
  });

  const choose = (next: ReplyPreference) => {
    onChange(next);
    setOpen(false);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Reply language, ${languageLabel(preference)}`}
        className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[12.5px] text-ink transition hover:bg-aubergine/[0.06] hover:text-aubergine"
      >
        <span className="sm:hidden">Reply</span>
        <span className="hidden sm:inline">Reply language</span>
        <span className="text-ink/50">·</span>
        <span className="max-w-[10rem] truncate font-medium text-aubergine">
          {languageLabel(preference)}
        </span>
        <ChevronDown className="h-3.5 w-3.5" />
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-hidden="true"
            tabIndex={-1}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-30 cursor-default bg-transparent"
          />

          <div
            className="absolute right-0 top-full z-40 mt-2 w-[290px] animate-slide-in rounded-lg border border-line bg-card p-2 shadow-[0_24px_60px_-30px_rgba(18,62,54,0.45)]"
            role="dialog"
            aria-label="Choose reply language"
          >
            <label className="flex items-center gap-2 rounded-md border border-line/80 bg-paper/60 px-2.5 py-2">
              <SearchIcon className="h-3.5 w-3.5 text-ink/60" />
              <span className="sr-only">Search languages</span>
              <input
                ref={searchRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') setOpen(false);
                  if (event.key === 'Enter' && filtered.length === 1) {
                    choose({ mode: 'explicit', language: filtered[0].value });
                  }
                }}
                placeholder="Search languages"
                className="w-full bg-transparent text-[12.5px] text-plum outline-none placeholder:text-ink/50"
              />
            </label>

            <div className="mt-1.5 max-h-64 overflow-y-auto">
              <button
                type="button"
                onClick={() => choose({ mode: 'auto', language: 'Auto' })}
                className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-[13px] transition hover:bg-lilac/60 ${
                  preference.mode === 'auto' ? 'bg-lilac/60 text-aubergine' : 'text-plum/85'
                }`}
              >
                <span>Auto — match my message</span>
                {preference.mode === 'auto' && <span className="text-[10px] text-aubergine/60">active</span>}
              </button>

              {filtered.map((option) => {
                const active =
                  preference.mode === 'explicit' &&
                  !preference.custom &&
                  preference.language === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => choose({ mode: 'explicit', language: option.value })}
                    className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-[13px] transition hover:bg-lilac/60 ${
                      active ? 'bg-lilac/60 text-aubergine' : 'text-plum/85'
                    }`}
                  >
                    <span>{option.label}</span>
                    {option.label !== option.value && (
                      <span className="text-[10.5px] text-ink/50">{option.value}</span>
                    )}
                  </button>
                );
              })}

              {otherMode ? (
                <div className="mt-1 flex items-center gap-1.5 px-1 pb-1">
                  <input
                    autoFocus
                    value={custom}
                    onChange={(event) => setCustom(event.target.value)}
                    placeholder="Type a language"
                    className="field !py-1.5 text-[12px]"
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && custom.trim()) {
                        choose({ mode: 'explicit', language: custom.trim(), custom: custom.trim() });
                      }
                    }}
                  />
                  <button
                    type="button"
                    disabled={!custom.trim()}
                    onClick={() =>
                      choose({ mode: 'explicit', language: custom.trim(), custom: custom.trim() })
                    }
                    className="btn-accent rounded-md px-2.5 py-1.5 text-[11.5px] font-medium disabled:opacity-40"
                  >
                    Use
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setOtherMode(true)}
                  className="flex w-full items-center rounded-md px-2.5 py-2 text-left text-[13px] text-plum/70 transition hover:bg-lilac/60"
                >
                  Other…
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
