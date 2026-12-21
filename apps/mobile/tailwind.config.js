/**
 * Brand tokens mirror the web app — see apps/mobile/design.md §2–3.
 *
 * NOTE: this app uses Tailwind v3 (required by @nativescript/tailwind), installed
 * locally in apps/mobile. The monorepo root has Tailwind v4 for the web apps.
 *
 * @type {import('tailwindcss').Config}
 */
module.exports = {
  // resolve globs relative to this file, not the CLI's cwd
  content: {
    relative: true,
    files: ['./src/**/*.{css,xml,html,ts}'],
  },
  // use the .ns-dark class to control dark mode (applied by NativeScript) - since 'media' (default) is not supported.
  darkMode: ['class', '.ns-dark'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#FFF7ED',
          100: '#FFEDD5',
          400: '#FB923C',
          DEFAULT: '#F97316',
          500: '#F97316',
          600: '#EA580C',
          700: '#C2410C',
        },
        brand: {
          DEFAULT: '#1E3A8A',
          deep: '#172554',
          ink: '#020617',
        },
      },
      fontFamily: {
        sans: ['Inter-Regular', 'Inter'],
      },
      // Size only, no line-height: NativeScript treats line-height as *extra* spacing
      // between lines, so Tailwind's defaults (e.g. text-sm → 1.25rem) leave big gaps
      // in wrapped text. Set lineHeight explicitly on a Label when needed.
      fontSize: {
        xs: '0.75rem',
        sm: '0.875rem',
        base: '1rem',
        lg: '1.125rem',
        xl: '1.25rem',
        '2xl': '1.5rem',
        '3xl': '1.875rem',
        '4xl': '2.25rem',
      },
      borderRadius: {
        '4xl': '32px',
      },
    },
  },
  plugins: [],
  corePlugins: {
    preflight: false, // disables browser-specific resets
  },
};
