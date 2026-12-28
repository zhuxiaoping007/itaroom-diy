import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';

/**
 * Converts CSS Color 4 space-separated rgb(R G B / A) syntax emitted by Tailwind v3
 * into Chrome 61-compatible rgba(R, G, B, A).
 */
function chrome61RgbCompat() {
  return {
    postcssPlugin: 'chrome61-rgb-compat',
    Declaration(decl) {
      if (decl.value && decl.value.includes('rgb(')) {
        decl.value = decl.value.replace(
          /rgb\(\s*(\d+)\s+(\d+)\s+(\d+)\s*\/\s*(var\([^)]+\)|[^)]+)\)/g,
          'rgba($1, $2, $3, $4)'
        );
      }
      if (decl.value && decl.value.includes('hsl(')) {
        decl.value = decl.value.replace(
          /hsl\(\s*([\d.]+(?:deg)?)\s+([\d.]+%)\s+([\d.]+%)\s*\/\s*(var\([^)]+\)|[^)]+)\)/g,
          'hsla($1, $2, $3, $4)'
        );
      }
    },
  };
}
chrome61RgbCompat.postcss = true;

export default {
  plugins: [tailwindcss(), autoprefixer(), chrome61RgbCompat()],
};
