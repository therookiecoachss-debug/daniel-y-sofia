// Compara nombres mediante huellas SHA-256, para que la lista publicada no se pueda leer.
// shortcut: quien ya sospeche de un nombre puede comprobarlo; para un acceso realmente privado hace falta un servidor.
const words = s => [...new Set(s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w => w && !['de', 'del', 'la', 'las', 'los', 'y'].includes(w)))].sort().slice(0, 8);
const print = async list => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('daniel-y-sofia|' + list.join(' '))))].map(b => b.toString(16).padStart(2, '0')).join('');
// todas las combinaciones de 2 o más palabras del nombre
const combos = list => list.reduce((all, w) => [...all, ...all.map(c => [...c, w])], [[]]).filter(c => c.length > 1);

// lo que se publica: huella de cada nombre completo y de sus versiones más cortas
const lockList = async names => {
  const lists = names.map(words).filter(w => w.length > 1);
  return {
    completos: (await Promise.all(lists.map(print))).sort(),
    partes: [...new Set(await Promise.all(lists.flatMap(w => combos(w).filter(c => c.length < w.length)).map(print)))].sort(),
  };
};
// Coincide sin importar tildes, mayúsculas ni segundos nombres: basta que el nombre más corto (2+ palabras) esté dentro del otro.
const isGuest = async (typed, locked) => {
  const w = words(typed);
  if (w.length < 2) return false;
  if (locked.partes.includes(await print(w))) return true;
  return (await Promise.all(combos(w).map(print))).some(p => locked.completos.includes(p));
};

(async () => {
  const ok = async (typed, names) => isGuest(typed, await lockList(names));
  console.assert(await ok(' ana  PEREZ', ['Ana María Pérez Soto']) && await ok('Ana Pérez Soto', ['Ana Pérez']) && await ok('Pérez Ana', ['Ana Pérez']), 'debe entrar');
  console.assert(!await ok('Ana', ['Ana Pérez']) && !await ok('Ana Soto', ['Ana Pérez']) && !await ok('Ana Soto Rojas', ['Ana Pérez Soto']) && !await ok('de la', ['Eva de la Fuente']) && !await ok('Ana Pérez', []), 'no debe entrar');
})();
