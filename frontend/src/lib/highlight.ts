import type { CodeLanguage } from '../types';

const KEYWORDS: Record<CodeLanguage, Set<string>> = {
  cpp: new Set(
    'alignas alignof and asm auto bool break case catch char class const constexpr continue decltype default delete do double else enum explicit export extern false float for friend goto if inline int long mutable namespace new noexcept nullptr operator private protected public register return short signed sizeof static struct switch template this throw true try typedef typename union unsigned using virtual void volatile while'.split(
      ' '
    )
  ),
  python: new Set(
    'and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield self'.split(
      ' '
    )
  ),
  java: new Set(
    'abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while true false null'.split(
      ' '
    )
  ),
  javascript: new Set(
    'async await break case catch class const continue debugger default delete do else export extends false finally for from function if import in instanceof let new null of return static super switch this throw true try typeof undefined var void while with yield'.split(
      ' '
    )
  ),
};

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/**
 * Small, dependency-free syntax highlighter. Comments, strings, numbers,
 * keywords and call sites are enough to read and translate a snippet.
 */
export function highlightCode(code: string, language: CodeLanguage): string {
  const pattern =
    /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)/g;

  let html = '';
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(code)) !== null) {
    html += escapeHtml(code.slice(lastIndex, match.index));

    const [raw, comment, string, number, word] = match;

    if (comment) {
      html += `<span class="tok-comment">${escapeHtml(raw)}</span>`;
    } else if (string) {
      html += `<span class="tok-string">${escapeHtml(raw)}</span>`;
    } else if (number) {
      html += `<span class="tok-number">${escapeHtml(raw)}</span>`;
    } else if (word) {
      const rest = code.slice(match.index + raw.length);
      const isCall = /^\s*\(/.test(rest);
      if (KEYWORDS[language].has(word)) {
        html += `<span class="tok-keyword">${escapeHtml(raw)}</span>`;
      } else if (isCall) {
        html += `<span class="tok-function">${escapeHtml(raw)}</span>`;
      } else {
        html += escapeHtml(raw);
      }
    }

    lastIndex = match.index + raw.length;
  }

  html += escapeHtml(code.slice(lastIndex));
  return html;
}
