// FitOS ESLint Flat Config — ESLint 9
// Explicitly enumerates all rules (no preset spreads) to avoid legacy true/false values.

import js from '@eslint/js'
import prettierConfig from 'eslint-config-prettier'
import importPlugin from 'eslint-plugin-import'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import noUnsanitized from 'eslint-plugin-no-unsanitized'
import reactPlugin from 'eslint-plugin-react'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'

const isProd = process.env.NODE_ENV === 'production'

export default [
  // ── 0. Global ignores (must be standalone — no `files` or `rules` here) ────
  {
    ignores: [
      'node_modules/**',
      'dist/**',
      'coverage/**',
      'android/**',
      'ios/**',
      'public/**',
      '*.min.js',
      'eslint-report.html',
    ],
  },

  // ── 1. Base JS recommended ─────────────────────────────────────────────────
  js.configs.recommended,

  // ── 1b. Disable ESLint rules that conflict with Prettier ──────────────────
  // (must come BEFORE our custom rules so our overrides still apply)
  prettierConfig,

  // ── 2. Main source config (JS + JSX) ──────────────────────────────────────
  {
    name: 'fitos/source',
    files: ['**/*.{js,jsx}'],

    plugins: {
      react: reactPlugin,
      'react-hooks': reactHooks,
      'jsx-a11y': jsxA11y,
      import: importPlugin,
      'no-unsanitized': noUnsanitized,
    },

    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        // Browser
        ...globals.browser,
        ...globals.es2021,
        // Allow both module & CJS patterns in JS files
        require: 'readonly',
        module: 'readonly',
        exports: 'readonly',
        __dirname: 'readonly',
        __filename: 'readonly',
        process: 'readonly',
        // React (global JSX transform)
        React: 'readonly',
        // Capacitor / native bridge globals
        nativeBridge: 'readonly',
      },
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },

    settings: {
      react: { version: 'detect' },
      // Tell eslint-plugin-import how to resolve @-aliases
      'import/resolver': {
        node: {
          extensions: ['.js', '.jsx'],
          moduleDirectory: ['node_modules', '.'],
        },
        alias: {
          map: [
            ['@', '.'],
            ['@components', './components'],
            ['@hooks', './hooks'],
            ['@services', './services'],
            ['@store', './store'],
            ['@utils', './utils'],
            ['@data', './data.js'],
          ],
          extensions: ['.js', '.jsx'],
        },
      },
    },

    rules: {
      // ── React Best Practices ────────────────────────────────────────────
      'react/react-in-jsx-scope': 'off', // React 17+ JSX transform
      'react/jsx-uses-react': 'off', // React 17+ JSX transform
      'react/jsx-uses-vars': 'error', // Prevent false unused-var on JSX tags
      'react/prop-types': 'off', // Off — project uses JS not TS prop validation
      'react/self-closing-comp': 'warn',
      'react/jsx-no-duplicate-props': 'error',
      'react/jsx-no-target-blank': ['error', { enforceDynamicLinks: 'always' }],
      'react/no-unknown-property': [
        'error',
        {
          // Allow Framer Motion animation props on motion.* elements
          ignore: [
            'animate',
            'initial',
            'exit',
            'transition',
            'variants',
            'whileHover',
            'whileTap',
            'whileFocus',
            'whileInView',
            'whileDrag',
            'drag',
            'dragConstraints',
            'dragElastic',
            'layout',
            'layoutId',
            'onAnimationStart',
            'onAnimationComplete',
          ],
        },
      ],
      'react/no-array-index-key': 'warn',
      'react/no-danger': 'warn',
      'react/no-direct-mutation-state': 'error',
      'react/no-deprecated': 'warn',
      'react/jsx-key': ['error', { checkFragmentShorthand: true }],
      'react/display-name': 'off', // Off — common pattern in this codebase
      'react/no-unescaped-entities': 'warn',
      'react/jsx-no-useless-fragment': 'warn',
      'react/no-children-prop': 'error',
      'react/no-string-refs': 'error',
      'react/no-render-return-value': 'error',

      // ── React Hooks ─────────────────────────────────────────────────────
      'react-hooks/rules-of-hooks': 'error', // MUST be error
      'react-hooks/exhaustive-deps': 'warn',

      // ── Import Sorting & Hygiene ─────────────────────────────────────────
      //
      // Enforced group order:
      //  1. react           — React itself & react-* (react-dom, react-router-dom)
      //  2. external        — npm packages (framer-motion, recharts, zustand…)
      //  3. internal        — @store, @data (project-wide singletons)
      //  4. @components     — React component files
      //  5. @hooks          — Custom hooks
      //  6. @services       — Service layer (db, sync, storage…)
      //  7. @utils / utils  — Pure utility functions & helpers
      //  8. styles          — *.css imports (always last)
      //
      'import/order': [
        'warn',
        {
          // ESLint-plugin-import group buckets (resolved via pathGroups below)
          groups: [
            'builtin', // node:* built-ins
            'external', // npm packages
            'internal', // @-aliased paths → mapped to these via pathGroups
            'parent', // ../
            'sibling', // ./
            'index', // ./index
            'object',
            'type',
          ],

          // Fine-grained ordering within external/internal
          pathGroups: [
            // ── 1. React first (before all other externals) ────────────────
            { pattern: 'react', group: 'external', position: 'before' },
            { pattern: 'react-dom', group: 'external', position: 'before' },
            { pattern: 'react-dom/*', group: 'external', position: 'before' },
            { pattern: 'react-router-dom', group: 'external', position: 'before' },
            { pattern: 'react-*', group: 'external', position: 'before' },

            // ── 3. Internal modules (project singletons) ───────────────────
            { pattern: '@store', group: 'internal', position: 'before' },
            { pattern: '@store/*', group: 'internal', position: 'before' },
            { pattern: '@data', group: 'internal', position: 'before' },
            { pattern: '../store', group: 'internal', position: 'before' },
            { pattern: '../store/*', group: 'internal', position: 'before' },
            { pattern: '../data.js', group: 'internal', position: 'before' },
            { pattern: './data.js', group: 'internal', position: 'before' },

            // ── 4. Components ──────────────────────────────────────────────
            { pattern: '@components', group: 'internal' },
            { pattern: '@components/*', group: 'internal' },
            { pattern: '../components', group: 'internal' },
            { pattern: '../components/*', group: 'internal' },
            { pattern: './components', group: 'internal' },
            { pattern: './components/*', group: 'internal' },

            // ── 5. Hooks ───────────────────────────────────────────────────
            { pattern: '@hooks', group: 'internal', position: 'after' },
            { pattern: '@hooks/*', group: 'internal', position: 'after' },
            { pattern: '../hooks', group: 'internal', position: 'after' },
            { pattern: '../hooks/*', group: 'internal', position: 'after' },
            { pattern: './hooks/*', group: 'internal', position: 'after' },

            // ── 6. Services ────────────────────────────────────────────────
            { pattern: '@services', group: 'internal', position: 'after' },
            { pattern: '@services/*', group: 'internal', position: 'after' },
            { pattern: '../services', group: 'internal', position: 'after' },
            { pattern: '../services/*', group: 'internal', position: 'after' },
            { pattern: './services/*', group: 'internal', position: 'after' },

            // ── 7. Utils ───────────────────────────────────────────────────
            { pattern: '@utils', group: 'internal', position: 'after' },
            { pattern: '@utils/*', group: 'internal', position: 'after' },
            { pattern: '../utils', group: 'internal', position: 'after' },
            { pattern: '../utils/*', group: 'internal', position: 'after' },
            { pattern: '../utils.js', group: 'internal', position: 'after' },
            { pattern: './utils.js', group: 'internal', position: 'after' },
            { pattern: './utils/*', group: 'internal', position: 'after' },

            // ── 8. Styles (always last) ────────────────────────────────────
            { pattern: '*.css', group: 'index', position: 'after' },
            { pattern: './*.css', group: 'index', position: 'after' },
            { pattern: '../*.css', group: 'index', position: 'after' },
          ],

          // Don't remove react from the external group (so position: 'before' works)
          pathGroupsExcludedImportTypes: ['react'],

          // Blank line between each group
          'newlines-between': 'always',

          alphabetize: { order: 'asc', caseInsensitive: true },
        },
      ],
      'import/no-duplicates': 'error',
      'import/no-self-import': 'error',
      'import/first': 'warn',
      'import/no-useless-path-segments': 'warn',

      // ── Unused Variables ─────────────────────────────────────────────────
      'no-unused-vars': [
        'warn',
        {
          vars: 'all',
          args: 'after-used',
          ignoreRestSiblings: true,
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          destructuredArrayIgnorePattern: '^_',
          caughtErrors: 'none', // Ignore catch(e) { }
        },
      ],

      // ── No Console (error in prod, warn in dev) ──────────────────────────
      'no-console': isProd
        ? ['error', { allow: ['warn', 'error'] }]
        : [
            'warn',
            {
              allow: [
                'warn',
                'error',
                'info',
                'debug',
                'group',
                'groupEnd',
                'groupCollapsed',
                'table',
                'time',
                'timeEnd',
              ],
            },
          ],

      // ── Accessibility ────────────────────────────────────────────────────
      'jsx-a11y/alt-text': 'error',
      'jsx-a11y/aria-props': 'error',
      'jsx-a11y/aria-proptypes': 'error',
      'jsx-a11y/aria-role': 'error',
      'jsx-a11y/aria-unsupported-elements': 'error',
      'jsx-a11y/click-events-have-key-events': 'off', // Off — mobile-first app
      'jsx-a11y/mouse-events-have-key-events': 'off', // Off — mobile-first app
      'jsx-a11y/heading-has-content': 'error',
      'jsx-a11y/img-redundant-alt': 'warn',
      'jsx-a11y/interactive-supports-focus': 'warn',
      'jsx-a11y/label-has-associated-control': 'warn',
      'jsx-a11y/no-access-key': 'warn',
      'jsx-a11y/no-autofocus': 'warn',
      'jsx-a11y/no-noninteractive-element-interactions': 'off', // Off — mobile-first app
      'jsx-a11y/no-noninteractive-tabindex': 'warn',
      'jsx-a11y/no-redundant-roles': 'warn',
      'jsx-a11y/role-has-required-aria-props': 'error',
      'jsx-a11y/role-supports-aria-props': 'error',
      'jsx-a11y/tabindex-no-positive': 'warn',
      'jsx-a11y/anchor-is-valid': 'warn',

      // ── Security ─────────────────────────────────────────────────────────
      'no-unsanitized/method': 'error',
      'no-unsanitized/property': 'error',
      'no-eval': 'error',
      'no-new-func': 'error',
      'no-script-url': 'error',
      'no-implied-eval': 'error',
      'no-prototype-builtins': 'warn', // Warn for existing code

      // ── General Code Quality ─────────────────────────────────────────────
      'no-debugger': isProd ? 'error' : 'warn',
      'no-var': 'warn', // Warn not error for existing code
      'prefer-const': 'warn',
      eqeqeq: ['warn', 'always', { null: 'ignore' }],
      'no-duplicate-imports': 'error',
      'no-undef': 'warn', // Warn — Capacitor/native APIs may not be typed
    },
  },

  // ── 3. Test file overrides ─────────────────────────────────────────────────
  {
    name: 'fitos/tests',
    files: ['tests/**/*.{js,jsx}', '**/*.test.{js,jsx}', '**/*.spec.{js,jsx}'],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
        describe: 'readonly',
        it: 'readonly',
        test: 'readonly',
        expect: 'readonly',
        beforeEach: 'readonly',
        afterEach: 'readonly',
        beforeAll: 'readonly',
        afterAll: 'readonly',
        vi: 'readonly',
        global: 'readonly',
      },
    },
    rules: {
      'no-console': 'off',
      'react/prop-types': 'off',
      'react/display-name': 'off',
      'no-unused-vars': 'warn',
      'no-undef': 'warn',
    },
  },

  // ── 4. Config / build scripts ──────────────────────────────────────────────
  {
    name: 'fitos/config-files',
    files: ['*.config.{js,mjs}', 'vite.config.js', 'postcss.config.js'],
    languageOptions: {
      globals: {
        ...globals.node,
        require: 'readonly',
        module: 'readonly',
        exports: 'readonly',
        __dirname: 'readonly',
        process: 'readonly',
      },
    },
    rules: {
      'no-console': 'off',
      'import/no-useless-path-segments': 'off',
      'no-undef': 'off',
    },
  },
]
