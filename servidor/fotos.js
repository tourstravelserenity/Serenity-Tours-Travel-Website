/* Fotos que rotan solas en la web: cada lunes (hora dominicana) cada espacio pasa a la siguiente de su lista.
   s: archivo en img/. m: versión para teléfono (portada). a: descripción. c: letrero. w y h: tamaño. p: encuadre.
   Para agregar una: sube el archivo a img/ y añade una línea a su espacio. La portada y "amanecer" o "playa" no deben repetir foto la misma semana. */
export const FOTOS = {
  portada: [
    { s: 'saona.webp', m: 'saona-m.webp', w: 1920, h: 1503, a: 'Playa con palmas y mar turquesa en Isla Saona' },
    { s: 'sol.webp', m: 'sol-m.webp', w: 1920, h: 1503, a: 'Sol sobre las montañas y las palmas', p: '50% 45%' }
  ],
  familia: [
    { s: 'familia.webp', w: 1392, h: 715, a: 'Grupo de viajeros de Serenity en una loma, sonriendo a la cámara' },
    { s: 'familia-2.webp', w: 1587, h: 518, a: 'Grupo de viajeros de Serenity en una loma, con los brazos en alto' }
  ],
  amanecer: [
    { s: 'amanecer.webp', a: 'Sol sobre las montañas y las palmas', c: 'Amanecer en la ruta' },
    { s: 'palma.webp', a: 'Palma dorada frente a las lomas', c: 'Vista desde la loma', p: '38% 50%' }
  ],
  lomas: [
    { s: 'lomas.webp', a: 'Lomas verdes con palmas' },
    { s: 'cascada.webp', a: 'Agua del río cayendo entre las piedras' }
  ],
  desayuno: [
    { s: 'desayuno.webp', a: 'Plato de desayuno servido con vista a las lomas', c: 'Desayuno con vista' },
    { s: 'desayuno-2.webp', a: 'Plato de desayuno sobre la baranda, con las lomas al fondo', c: 'Desayuno con vista' }
  ]
};
/* semanas desde un lunes fijo, en hora dominicana (UTC-4) */
export const semana = (t = Date.now()) => Math.floor((t - 4 * 36e5 - Date.UTC(2026, 11, 21)) / 6048e5);
const de = (k, n) => { const l = FOTOS[k]; return l && l[((n % l.length) + l.length) % l.length] };
export const rota = (res, n) => new HTMLRewriter()
  .on('source[data-f]', { element(e) { const x = de(e.getAttribute('data-f'), n); if (x?.m) e.setAttribute('srcset', 'img/' + x.m) } })
  .on('img[data-f]', { element(e) {
    const x = de(e.getAttribute('data-f'), n); if (!x) return;
    e.setAttribute('src', 'img/' + x.s); e.setAttribute('alt', x.a); if (x.w) { e.setAttribute('width', String(x.w)); e.setAttribute('height', String(x.h)) } if (x.p) e.setAttribute('style', 'object-position:' + x.p);
  } })
  .on('figcaption[data-f]', { element(e) { const x = de(e.getAttribute('data-f'), n); if (x?.c) e.setInnerContent(x.c) } })
  .transform(res);
