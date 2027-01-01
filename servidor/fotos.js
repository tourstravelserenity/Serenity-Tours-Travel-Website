/* Fotos que se intercalan solas: cada lunes (hora dominicana) cambia la mezcla. Las fotos se repiten con el tiempo, nunca en la misma semana.
   s: archivo en img/. m: versión para teléfono (solo portada). a: descripción. w y h: tamaño. p: encuadre.
   g: tema; dos fotos del mismo tema no salen juntas. f: forma ideal (alto, ancho, grande); sin f sirve en cualquier espacio.
   Para agregar una: sube el archivo a img/ y añade una línea en su lista. */
export const FOTOS = {
  portada: [
    { s: 'saona.webp', m: 'saona-m.webp', w: 1920, h: 1503, g: 'saona', a: 'Playa con palmas y mar turquesa en Isla Saona' },
    { s: 'sol.webp', m: 'sol-m.webp', w: 1920, h: 1503, g: 'sol', a: 'Sol sobre las montañas y las palmas', p: '50% 45%' },
    { s: 'montana.webp', m: 'montana-m.webp', w: 1920, h: 1120, g: 'lomas', a: 'Lomas verdes con palmas', p: '50% 30%' },
    { s: 'mar.webp', m: 'mar-m.webp', w: 1920, h: 1219, g: 'lancha', a: 'Lancha con viajeros sobre el mar turquesa', p: '50% 50%' },
    { s: 'redonda.webp', m: 'redonda-m.webp', w: 1920, h: 1120, g: 'redonda', a: 'Campos verdes, palmas y mar desde Montaña Redonda', p: '70% 50%' }
  ],
  familia: [
    { s: 'familia.webp', w: 1392, h: 715, a: 'Grupo de viajeros de Serenity en una loma, sonriendo a la cámara' },
    { s: 'familia-2.webp', w: 1587, h: 518, a: 'Grupo de viajeros de Serenity en una loma, con los brazos en alto' }
  ],
  seguridad: [
    { s: 'seguridad.webp', w: 1300, h: 924, a: 'Viajero con chaleco salvavidas riendo dentro del río' },
    { s: 'cascada.webp', w: 800, h: 520, g: 'agua', a: 'Agua del río cayendo entre las piedras' }
  ]
};
export const GALERIA = [
  { s: 'rio.webp', g: 'rio', f: 'alto', a: 'Poza turquesa y cascada en Río Partido, con la bandera dominicana' },
  { s: 'bandera.webp', g: 'bandera', f: 'grande', p: '50% 20%', a: 'Dos viajeros en el río sostienen la bandera dominicana' },
  { s: 'tirolina.webp', g: 'tirolina', f: 'ancho', p: '50% 50%', a: 'Viajero de espaldas en la tirolina sobre las lomas verdes de Montaña Redonda' },
  { s: 'amanecer.webp', g: 'sol', f: 'alto', p: '78% 40%', a: 'Sol sobre las montañas y las palmas' },
  { s: 'lomas.webp', g: 'lomas', a: 'Lomas verdes con palmas' },
  { s: 'desayuno.webp', g: 'desayuno', p: '50% 85%', a: 'Plato de desayuno servido con vista a las lomas' },
  { s: 'catamaran.webp', g: 'catamaran', f: 'ancho', p: '50% 62%', a: 'Catamarán blanco sobre el mar turquesa, camino a Isla Saona' },
  { s: 'playa.webp', g: 'saona', f: 'ancho', p: '50% 70%', a: 'Playa de arena blanca con palmas en Isla Saona' },
  { s: 'lancha.webp', g: 'lancha', f: 'ancho', p: '50% 25%', a: 'Lancha con viajeros sobre el mar turquesa' },
  { s: 'palma.webp', g: 'palma', f: 'alto', p: '38% 50%', a: 'Palma dorada frente a las lomas' },
  { s: 'redonda-vista.webp', g: 'redonda', f: 'ancho', p: '60% 40%', a: 'Campos verdes, palmas y mar desde Montaña Redonda' },
  { s: 'cascada.webp', g: 'agua', a: 'Agua del río cayendo entre las piedras' },
  { s: 'poza.webp', g: 'rio', f: 'alto', p: '70% 40%', a: 'Cascada entre rocas en Río Partido, con la bandera dominicana' },
  { s: 'montanas.webp', g: 'lomas', f: 'ancho', p: '50% 80%', a: 'Cordillera verde bajo un cielo nublado' },
  { s: 'saona-agua.webp', g: 'agua-saona', f: 'alto', p: '50% 65%', a: 'Agua cristalina y cielo azul en Isla Saona' },
  { s: 'amanecer-2.webp', g: 'sol', f: 'alto', p: '70% 30%', a: 'Sol sobre las montañas, entre un árbol y la hierba' },
  { s: 'desayuno-2.webp', g: 'desayuno', a: 'Plato de desayuno sobre la baranda, con las lomas al fondo' }
];
/* espacios de la galería, en el orden de la página: 0 alto, 1 grande, 2 alto, 3 y 4 pequeños, 5 a 7 anchos */
const FORMA = ['alto', 'grande', 'alto', '', '', 'ancho', 'ancho', 'ancho'];
/* semanas desde un lunes fijo, en hora dominicana (UTC-4) */
export const semana = (t = Date.now()) => Math.floor((t - 4 * 36e5 - Date.UTC(2026, 11, 21)) / 6048e5);
const mod = (n, l) => ((n % l) + l) % l;
export const mezcla = n => {
  const x = { portada: 0, familia: 0, seguridad: 0 }; for (const k in x) x[k] = FOTOS[k][mod(n, FOTOS[k].length)];
  const usados = new Set([x.portada.g, x.seguridad.g].filter(Boolean)), v = [], L = GALERIA.length;
  for (let i = 0; i < L && v.length < 8; i++) { const f = GALERIA[mod(n * 5 + i, L)]; if (!usados.has(f.g)) { usados.add(f.g); v.push(f) } }
  /* primero cada foto en la forma que le queda, después las demás donde quepan */
  const h = Array(8).fill(null), toma = ok => { const i = v.findIndex(ok); return i < 0 ? null : v.splice(i, 1)[0] };
  FORMA.forEach((f, i) => { if (f) h[i] = toma(y => y.f === f) });
  FORMA.forEach((f, i) => { if (!f) h[i] = toma(y => !y.f) });
  for (const i of [1, 5, 6, 7, 0, 2, 3, 4]) if (!h[i]) h[i] = toma(y => i === 1 || i > 4 ? y.f !== 'alto' : true) || toma(() => true);
  return { ...x, galeria: h };
};
export const rota = (res, n) => {
  const M = mezcla(n), de = e => { const k = e.getAttribute('data-f'); return /^\d$/.test(k) ? M.galeria[k] : M[k] };
  return new HTMLRewriter()
    .on('source[data-f]', { element(e) { const x = de(e); if (x?.m) e.setAttribute('srcset', 'img/' + x.m) } })
    .on('img[data-f]', { element(e) {
      const x = de(e); if (!x) return;
      e.setAttribute('src', 'img/' + x.s); e.setAttribute('alt', x.a); if (x.w) { e.setAttribute('width', String(x.w)); e.setAttribute('height', String(x.h)) }
      if (x.p || !x.w) e.setAttribute('style', 'object-position:' + (x.p || '50% 50%'));
    } })
    .transform(res);
};
