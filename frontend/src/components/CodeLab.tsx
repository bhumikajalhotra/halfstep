import { useMemo, useState } from 'react';
import Editor from 'react-simple-code-editor';
import { ApiError, api } from '../lib/api';
import { highlightCode } from '../lib/highlight';
import type { CodeLanguage } from '../types';
import { CodeIcon, CopyIcon } from './icons';

const LANGUAGES: Array<{ value: CodeLanguage; label: string }> = [
  { value: 'cpp', label: 'C++' },
  { value: 'python', label: 'Python' },
  { value: 'java', label: 'Java' },
  { value: 'javascript', label: 'JavaScript' },
];

interface CodeLabProps {
  code: string;
  language: CodeLanguage;
  onCodeChange: (code: string) => void;
  onLanguageChange: (language: CodeLanguage) => void;
  onRemove: () => void;
}

export function CodeLab({
  code,
  language,
  onCodeChange,
  onLanguageChange,
  onRemove,
}: CodeLabProps) {
  const [target, setTarget] = useState<CodeLanguage>(language === 'python' ? 'cpp' : 'python');
  const [converting, setConverting] = useState(false);
  const [preview, setPreview] = useState<{ code: string; language: CodeLanguage } | null>(null);
  const [needsMore, setNeedsMore] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [restorePoint, setRestorePoint] = useState<{ code: string; language: CodeLanguage } | null>(
    null
  );

  const targetLabel = useMemo(
    () => LANGUAGES.find((item) => item.value === target)?.label ?? 'Python',
    [target]
  );

  const convert = async () => {
    if (!code.trim() || converting || target === language) return;

    setConverting(true);
    setError(null);
    setNeedsMore(null);
    setCopied(false);

    try {
      const response = await api.convert(code, language, target);
      if (response.code) {
        setPreview({ code: response.code, language: target });
      } else {
        setPreview(null);
        setNeedsMore(response.message || 'I need the complete code before translating.');
      }
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : 'The converter is unavailable. Your code is unchanged.';
      setError(message);
    } finally {
      setConverting(false);
    }
  };

  const copy = async () => {
    if (!preview) return;
    try {
      await navigator.clipboard.writeText(preview.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setError('Could not copy automatically. Select the preview text and copy it manually.');
    }
  };

  const useVersion = () => {
    if (!preview) return;
    if (!restorePoint) setRestorePoint({ code, language });
    onCodeChange(preview.code);
    onLanguageChange(preview.language);
    setPreview(null);
    setNeedsMore(null);
  };

  const restore = () => {
    if (!restorePoint) return;
    onCodeChange(restorePoint.code);
    onLanguageChange(restorePoint.language);
    setRestorePoint(null);
    setPreview(null);
    setNeedsMore(null);
  };

  return (
    <div className="mt-3 rounded-lg border border-line bg-card/60 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
          <CodeIcon className="h-3.5 w-3.5" />
          Attached code
        </p>
        <button
          type="button"
          onClick={onRemove}
          className="text-[11.5px] text-ink underline underline-offset-2 transition hover:text-aubergine"
        >
          Remove code
        </button>
      </div>

      <div className="mt-2.5 flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1">
          <span className="text-[9.5px] uppercase tracking-[0.12em] text-ink">Language</span>
          <select
            value={language}
            onChange={(event) => onLanguageChange(event.target.value as CodeLanguage)}
            className="field !w-auto !py-1.5 text-[12.5px]"
            aria-label="Code language"
          >
            {LANGUAGES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-[9.5px] uppercase tracking-[0.12em] text-ink">Convert to</span>
          <select
            value={target}
            onChange={(event) => setTarget(event.target.value as CodeLanguage)}
            className="field !w-auto !py-1.5 text-[12.5px]"
            aria-label="Target language"
          >
            {LANGUAGES.map((item) => (
              <option key={item.value} value={item.value} disabled={item.value === language}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          onClick={() => void convert()}
          disabled={!code.trim() || converting || target === language}
          className="btn-accent rounded-md px-3 py-2 text-[12px] font-medium"
        >
          {converting ? 'Converting…' : 'Convert'}
        </button>

        {restorePoint && (
          <button
            type="button"
            onClick={restore}
            className="text-[11.5px] text-ink underline underline-offset-2 transition hover:text-aubergine"
          >
            Restore original
          </button>
        )}
      </div>

      <div className="code-surface mt-2.5 overflow-hidden rounded-md border border-line">
        <Editor
          value={code}
          onValueChange={onCodeChange}
          highlight={(value) => highlightCode(value, language)}
          padding={14}
          placeholder="Paste or write your Binary Search implementation…"
          textareaId="code-editor"
          className="min-h-[150px]"
          style={{
            fontFamily: '"IBM Plex Mono", monospace',
            fontSize: 13,
            lineHeight: 1.65,
            minHeight: 150,
          }}
        />
      </div>

      <p className="mt-1.5 text-[10.5px] text-ink/70">
        Optional. Conversion is translation only — it never runs the code and never submits a turn.
      </p>

      {error && (
        <p role="alert" className="mt-2 text-[12px] text-[#A14A2A] dark:text-rose-200">
          {error}
        </p>
      )}

      {needsMore && (
        <p role="status" className="mt-2 rounded-md bg-lilac/70 px-3 py-2 text-[12.5px] text-aubergine">
          {needsMore}
        </p>
      )}

      {preview && (
        <div className="mt-3 overflow-hidden rounded-md border border-line">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-lilac/50 px-3 py-2">
            <p className="text-[11.5px] font-semibold text-aubergine">{targetLabel} preview</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void copy()}
                className="inline-flex items-center gap-1 text-[11.5px] text-aubergine underline underline-offset-2"
              >
                <CopyIcon className="h-3 w-3" />
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={useVersion}
                className="rounded-md bg-aubergine px-2.5 py-1 text-[11.5px] font-medium text-paper transition hover:bg-onyx"
              >
                Use this version
              </button>
            </div>
          </div>

          <pre
            className="code-surface max-h-[240px] overflow-auto p-3.5 text-[12.5px] leading-relaxed"
            aria-label={`${targetLabel} translation preview`}
          >
            <code
              dangerouslySetInnerHTML={{
                __html: highlightCode(preview.code, preview.language),
              }}
            />
          </pre>
        </div>
      )}
    </div>
  );
}
