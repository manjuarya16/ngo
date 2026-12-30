/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
    "node_modules/@frostui/tailwindcss/dist/*.js"
  ],
  darkMode: ['class', '[data-mode="dark"]'],
  theme: {
    container: {
      center: true,
    },
    fontFamily: {
      'base': ['Inter', 'sans-serif'],
      'display': ['Sora', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      'sans': ['Plus Jakarta Sans', 'ui-sans-serif', 'system-ui', 'sans-serif'],
    },
    extend: {
      colors: {
        'primary': '#2563EB',
        'secondary': '#68625D',
        'success': '#1CB454',
        'warning': '#E2A907',
        'info': '#0895D8',
        'danger': '#E63535',
        'light': '#eef2f7',
        'dark': '#313a46',
        brand: {
          DEFAULT: "var(--brand, #fec74b)",
          foreground: "var(--brand-foreground, #30250a)",
          soft: "var(--brand-soft, #a98c49)",
        },
        border: "var(--border, #e4d9c0)",
        input: "var(--input, #e4d9c0)",
        ring: "var(--ring, #fec74b)",
        background: "var(--background, #f9f6ef)",
        foreground: "var(--foreground, #161f30)",
        muted: {
          DEFAULT: "var(--muted, #f0ebe0)",
          foreground: "var(--muted-foreground, #555b66)",
        },
        accent: {
          DEFAULT: "var(--accent, #fdf3d8)",
          foreground: "var(--accent-foreground, #30250a)",
        },
        popover: {
          DEFAULT: "var(--popover, #ffffff)",
          foreground: "var(--popover-foreground, #161f30)",
        },
        card: {
          DEFAULT: "var(--card, #ffffff)",
          foreground: "var(--card-foreground, #161f30)",
        },
        destructive: {
          DEFAULT: "var(--destructive, #ef4444)",
          foreground: "var(--destructive-foreground, #f9f6ef)",
        },
        teal: "var(--teal, #e4c275)",
        surface: {
          DEFAULT: "var(--surface, #f5f0e6)",
          2: "var(--surface-2, #ede7d8)",
        },
      },
      keyframes: {
        load: {
          '0%': { width: '0%' },
          '100%': { width: '100%' },
        }
      },
    },
  },
  plugins: [
    require('@frostui/tailwindcss/plugin'),
    require('@tailwindcss/forms'),
    require('@tailwindcss/typography'),
    require('@tailwindcss/aspect-ratio'),
  ],
}
