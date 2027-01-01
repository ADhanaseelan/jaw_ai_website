/** Colours come from CSS variables (see src/index.css) so one class works in both themes. */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    screens: {
      xs: '420px',
      sm: '640px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
      '2xl': '1536px',
      '3xl': '1920px',
      '4xl': '2560px',
    },
    extend: {
      colors: {
        bg: v('bg'), card: v('card'), side: v('side'), line: v('line'), ink: v('ink'), mute: v('mute'),
        soft: v('soft'), track: v('track'), brand: v('brand'), 'on-brand': v('on-brand'), accent: v('accent'),
        ok: v('ok'), 'ok-bg': v('ok-bg'), bad: v('bad'), 'bad-bg': v('bad-bg'),
        warn: v('warn'), 'warn-bg': v('warn-bg'), off: v('off'), 'off-bg': v('off-bg'),
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', 'Inter', 'system-ui', 'sans-serif'],
      },
      maxWidth: { page: '1600px', 'page-xl': '2000px' },
    },
  },
  plugins: [],
};
