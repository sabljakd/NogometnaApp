// Paket za lozinke je velik, a treba samo timovima s lozinkom. Učita se tek
// kad se lozinka stvarno provjerava ili postavlja.
const load = async () => {
  const module = await import('bcryptjs');
  return module.default || module;
};

export const hashText = async (text, rounds) => (await load()).hash(text, rounds);
export const compareHash = async (text, hash) => (await load()).compare(text, hash);
