/** Inter for share cards: the image renderer's built-in font has no bold weight. */
const files = Promise.all([
  fetch(new URL('../../assets/fonts/inter-latin-400-normal.woff', import.meta.url)).then((r) => r.arrayBuffer()),
  fetch(new URL('../../assets/fonts/inter-latin-800-normal.woff', import.meta.url)).then((r) => r.arrayBuffer()),
]);

export async function cardFonts() {
  const [regular, bold] = await files;
  return [
    { name: 'Inter', data: regular, weight: 400 as const },
    { name: 'Inter', data: bold, weight: 800 as const },
  ];
}
