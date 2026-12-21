const theme = {
  "colors": {
    "outline-variant": "#50586b",
    "on-tertiary-fixed-variant": "#5c4300",
    "tertiary-fixed": "#ffdf9f",
    "tertiary": "#ffc32d",
    "tertiary-container": "#e0a800",
    "surface-dim": "#10131c",
    "surface-container-high": "#242936",
    "surface-container-highest": "#303647",
    "on-tertiary-fixed": "#261a00",
    "surface-variant": "#303647",
    "on-secondary-fixed-variant": "#544600",
    "on-background": "#ebe1d1",
    "surface-tint": "#ffb95f",
    "primary": "#ffca68",
    "primary-fixed-dim": "#ffb95f",
    "inverse-on-surface": "#353025",
    "secondary-fixed-dim": "#e9c400",
    "on-primary-fixed": "#2a1700",
    "background": "#0d1019",
    "on-secondary-fixed": "#221b00",
    "surface-bright": "#3e392e",
    "on-tertiary": "#402d00",
    "primary-fixed": "#ffddb8",
    "on-primary": "#472a00",
    "tertiary-fixed-dim": "#f9bd22",
    "error-container": "#93000a",
    "on-secondary": "#3a3000",
    "primary-container": "#ffc35c",
    "surface-container": "#1c202e",
    "outline": "#a3aabc",
    "surface-container-lowest": "#0b0e16",
    "surface-container-low": "#161a25",
    "secondary-fixed": "#ffe16d",
    "on-secondary-container": "#725f00",
    "on-surface": "#f6f7fb",
    "inverse-primary": "#855300",
    "inverse-surface": "#ebe1d1",
    "on-primary-container": "#211705",
    "on-primary-fixed-variant": "#653e00",
    "on-tertiary-container": "#584000",
    "surface": "#121621",
    "secondary-container": "#ffdb3c",
    "on-surface-variant": "#b7becd",
    "error": "#ffb4ab",
    "on-error": "#690005",
    "on-error-container": "#ffdad6",
    "secondary": "#fafafa"
  },
  "borderRadius": {
    "DEFAULT": "0.25rem",
    "lg": "0.5rem",
    "xl": "0.75rem",
    "full": "9999px"
  },
  "spacing": {
    "space-lg": "1.5rem",
    "space-xs": "0.25rem",
    "margin": "2.5rem",
    "margin-mobile": "1rem",
    "space-xl": "2.5rem",
    "gutter": "1.5rem",
    "gutter-mobile": "1rem",
    "space-sm": "0.5rem",
    "space-md": "1rem"
  },
  "fontFamily": {
    "body-lg": [
      "Outfit",
      "sans-serif"
    ],
    "body-md": [
      "Outfit",
      "sans-serif"
    ],
    "body-sm": [
      "Outfit",
      "sans-serif"
    ],
    "headline-xl": [
      "Outfit",
      "sans-serif"
    ],
    "headline-lg": [
      "Outfit",
      "sans-serif"
    ],
    "headline-md": [
      "Outfit",
      "sans-serif"
    ],
    "headline-sm": [
      "Outfit",
      "sans-serif"
    ],
    "label-xs": [
      "Outfit",
      "sans-serif"
    ],
    "label-sm": [
      "Outfit",
      "sans-serif"
    ],
    "label-md": [
      "Outfit",
      "sans-serif"
    ]
  },
  opacity: Object.fromEntries(Array.from({ length: 101 }, (_, i) => [i, i / 100]))
};

module.exports = {
  content: ['./views/**/*.{html,js}', './public/shared/*.js'],
  darkMode: 'class',
  theme: { extend: theme }
};
