/** @type {import('tailwindcss').Config} */
const token = (name) =>
  `color-mix(in oklch, var(--${name}) calc(<alpha-value> * 100%), transparent)`

module.exports = {
  mode: "jit",
  darkMode: "class",
  content: ["./sidepanel.tsx", "./tabs/**/*.tsx"],
  plugins: [require("@tailwindcss/typography")],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "Instrument Sans Variable",
          "Instrument Sans",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "sans-serif"
        ]
      },
      colors: {
        background: token("background"),
        foreground: token("foreground"),
        card: {
          DEFAULT: token("card"),
          foreground: token("card-foreground")
        },
        popover: {
          DEFAULT: token("popover"),
          foreground: token("popover-foreground")
        },
        primary: {
          DEFAULT: token("primary"),
          foreground: token("primary-foreground")
        },
        secondary: {
          DEFAULT: token("secondary"),
          foreground: token("secondary-foreground")
        },
        muted: {
          DEFAULT: token("muted"),
          foreground: token("muted-foreground")
        },
        accent: {
          DEFAULT: token("accent"),
          foreground: token("accent-foreground")
        },
        border: "var(--border)",
        input: "var(--input)",
        outline: token("outline"),
        success: token("success"),
        warning: token("warning"),
        error: token("error")
      }
    }
  }
}
