/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        abyssal: {
          shadow: '#112024',
          slate: '#182B30',
          teal: '#164346',
          lift: '#1E5054',
        },
        stone: {
          warm: '#D8D7D2',
          muted: '#9EA6A3',
          ivory: '#F4F3EF',
        },
        vermilion: {
          DEFAULT: '#9E291E',
          oxblood: '#7B241E',
        },
        primary: {
          50: '#fdf4f2',
          100: '#fbe5e2',
          200: '#f7cec8',
          300: '#f0aba1',
          400: '#e47a6c',
          500: '#c84b3b',
          600: '#9E291E',
          700: '#7B241E',
          800: '#641F1A',
          900: '#531C18',
        },
      },
      fontFamily: {
        serif: ['"Noto Serif SC"', '"Instrument Serif"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
    },
  },
  plugins: [],
};
