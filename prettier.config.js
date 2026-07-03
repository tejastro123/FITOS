// prettier.config.js — FitOS Prettier Configuration
// Using JS format to support comments (JSON does not allow them)

/** @type {import("prettier").Config} */
export default {
  // ── Indentation ──────────────────────────────────────────────────────────
  tabWidth: 2,
  useTabs: false,

  // ── Quotes ───────────────────────────────────────────────────────────────
  singleQuote: true, // JS/TS: 'single'
  jsxSingleQuote: false, // JSX:   "double"  (HTML convention)
  quoteProps: 'as-needed', // Only quote object keys when required

  // ── Semicolons ───────────────────────────────────────────────────────────
  semi: false, // No trailing semicolons

  // ── Line Width ───────────────────────────────────────────────────────────
  printWidth: 100, // Wrap at 100 chars
  proseWrap: 'preserve', // Don't rewrap markdown prose

  // ── Trailing Commas ──────────────────────────────────────────────────────
  trailingComma: 'es5', // Trailing commas where valid in ES5 (objects, arrays)

  // ── Object Formatting ────────────────────────────────────────────────────
  bracketSpacing: true, // { foo: bar }  not {foo: bar}
  bracketSameLine: false, // JSX closing > on its own line

  // ── JSX Formatting ───────────────────────────────────────────────────────
  // jsxBracketSameLine is DEPRECATED — use bracketSameLine above
  singleAttributePerLine: false, // Allow multiple props per line

  // ── Arrow Functions ──────────────────────────────────────────────────────
  arrowParens: 'always', // Always: (x) => x  not x => x

  // ── End of Line ──────────────────────────────────────────────────────────
  endOfLine: 'lf', // Unix line endings (consistent cross-platform)

  // ── Embedded Language Formatting ─────────────────────────────────────────
  embeddedLanguageFormatting: 'auto',

  // ── HTML Whitespace ──────────────────────────────────────────────────────
  htmlWhitespaceSensitivity: 'css',

  // ── Per-language overrides ───────────────────────────────────────────────
  overrides: [
    {
      files: '*.css',
      options: {
        singleQuote: false, // CSS convention: double quotes in url()
      },
    },
    {
      files: '*.json',
      options: {
        printWidth: 80,
        tabWidth: 2,
      },
    },
    {
      files: ['*.md', '*.mdx'],
      options: {
        printWidth: 80,
        proseWrap: 'always', // Hard-wrap markdown at 80 chars
      },
    },
  ],
}
