/* Reservas de Serenity Tours & Travel.
   Público: GET /api/cupos y POST /api/reservar.
   Privado (requiere la clave PANEL_CLAVE): /api/panel/*.
   No escribas aquí claves, datos de clientes ni cuentas: este repositorio es público. */
import { DurableObject } from 'cloudflare:workers';

const J = (d, s = 200, h = {}) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...h } });
const norm = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const clave = r => (r.fecha || '') + '|' + norm(r.excursion);
const firme = r => r.estado === 'confirmada' || r.estado === 'realizada';
const txt = (v, n) => String(v ?? '').replace(/[\u0000-\u001f;]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async t => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
const hoyRD = () => new Date(Date.now() - 4 * 36e5).toISOString().slice(0, 10);
const MIN = 12, SESION = 14 * 864e5, GALLETA = '__Host-serenity';
const ESTADOS = ['nueva', 'espera', 'confirmada', 'realizada', 'cancelada'];
const CAMPOS_R = { codigo: 20, nombre: 80, telefono: 24, excursion: 80, fecha: 10, parada: 100, personas: 0, total: 0, abonado: 0, estado: 12, grupo: 60, acompanantes: 5000, emergencia: 140, salud: 400, fotos: 3, nota: 600, creada: 30, recordado: 10, origen: 20 };
const CAMPOS_S = { excursion: 80, fecha: 10, cupo: 0, deposito: 0, depfijo: 0, limite: 10, adulto: 0, pareja: 0, nino: 0, desde: 0, hasta: 0, bebe: 0, paradas: 2000, incluye: 3000 };
const filtra = (d, C) => { const o = {}; for (const k in C) if (k in d) { const v = d[k]; o[k] = C[k] ? String(v ?? '').slice(0, C[k]) : v == null || v === '' ? null : Number.isFinite(+v) && +v >= 0 ? +v : null } return o };

const SALIDA = { excursion: 'Ballenas jorobadas + Samaná + Cayo Levantado', fecha: '2027-02-28', cupo: 44, deposito: null, depfijo: 1000, limite: '2027-02-18', adulto: 3800, pareja: null, nino: 1200, desde: 4, hasta: 6, bebe: 0,
  paradas: 'Sambil, 5:00 a. m.\nSabana Larga esquina Las Américas, 5:15 a. m.\nCaribe Tours, carretera de Samaná esquina Las Américas, 5:45 a. m.',
  incluye: 'Transporte ida y vuelta desde Santo Domingo\nAvistamiento de ballenas jorobadas\nTransporte marítimo a las actividades\nDesayuno y almuerzo\nAgua y refrescos\nGuía nacional y equipo Serenity\nSillas de playa\nBrazalete de identificación' };

export class Reservas extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS docs(col TEXT, id TEXT, data TEXT, PRIMARY KEY(col,id))');
    this.sql.exec('CREATE TABLE IF NOT EXISTS sesiones(h TEXT PRIMARY KEY, k TEXT, vence INTEGER)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS intentos(q TEXT, t INTEGER)');
    if (!this.lee('config', 'inicio')) ctx.storage.transactionSync(() => {
      this.pon('salidas', 'ballenas-jorobadas-samana-cayo-levantado_2027-02-28', SALIDA);
      for (const n of [1, 2]) this.pon('reservas', 'anotada-' + n, { codigo: '', nombre: `Reserva ${n} por completar`, telefono: '', excursion: SALIDA.excursion, fecha: SALIDA.fecha, parada: '', personas: 1, total: null, abonado: 0, estado: 'confirmada', grupo: '', acompanantes: '', emergencia: '', salud: '', fotos: 'No', nota: 'Anotada antes de activar el sistema. Completa nombre, teléfono, parada y lo que pagó.', creada: new Date().toISOString() });
      this.pon('config', 'inicio', { t: Date.now() });
    });
  }
  lee(c, i) { const r = this.sql.exec('SELECT data FROM docs WHERE col=? AND id=?', c, i).toArray()[0]; return r ? JSON.parse(r.data) : null }
  pon(c, i, d) { this.sql.exec('INSERT INTO docs VALUES(?,?,?) ON CONFLICT(col,id) DO UPDATE SET data=excluded.data', c, i, JSON.stringify(d)) }
  todos(c) { return this.sql.exec('SELECT id,data FROM docs WHERE col=? ORDER BY id', c).toArray().map(r => ({ ...JSON.parse(r.data), id: r.id })) }
  ocupados(s, menos) { return this.todos('reservas').filter(r => firme(r) && r.id !== menos && clave(r) === clave(s)).reduce((a, r) => a + (+r.personas || 0), 0) }
  salida(r) { return this.todos('salidas').find(s => clave(s) === clave(r)) }
  /* true si se pasó del límite de intentos en la ventana */
  lleno(q, max, ms) { this.sql.exec('DELETE FROM intentos WHERE t<?', Date.now() - 864e5); return this.sql.exec('SELECT COUNT(*) n FROM intentos WHERE q=? AND t>?', q, Date.now() - ms).one().n >= max }
  anota(q) { this.sql.exec('INSERT INTO intentos VALUES(?,?)', q, Date.now()) }

  async fetch(req) {
    const u = new URL(req.url), p = u.pathname, m = req.method, ip = req.headers.get('cf-connecting-ip') || 'x';
    let b = {};
    if (m !== 'GET') {
      const o = req.headers.get('origin');
      if (!/^application\/json/.test(req.headers.get('content-type') || '') || (o && o !== u.origin)) return J({ error: 'No permitido' }, 403);
      const t = await req.text(); if (t.length > 20000) return J({ error: 'Demasiado largo' }, 413);
      try { b = JSON.parse(t || '{}') } catch { return J({ error: 'Datos inválidos' }, 400) }
      if (!b || typeof b !== 'object' || Array.isArray(b)) return J({ error: 'Datos inválidos' }, 400);
    }
    if (p === '/api/cupos' && m === 'GET') return J({ salidas: this.todos('salidas').filter(s => s.fecha >= hoyRD()).map(s => ({ excursion: s.excursion, fecha: s.fecha, cupo: s.cupo, ocupados: this.ocupados(s) })) });
    if (p === '/api/reservar' && m === 'POST') return this.reservar(b, ip);
    if (!p.startsWith('/api/panel/')) return J({ error: 'No existe' }, 404);
    const K = String(this.env.PANEL_CLAVE || '').trim();
    if (K.length < MIN) return J({ error: 'sin_clave' }, 503);
    const kh = await sha('panel:' + K);
    if (p === '/api/panel/entrar' && m === 'POST') {
      if (this.lleno('e:' + ip, 6, 9e5) || this.lleno('e', 60, 36e5)) return J({ error: 'Demasiados intentos. Espera 15 minutos.' }, 429);
      if (await sha('panel:' + String(b.clave || '').trim()) !== kh) { this.anota('e:' + ip); this.anota('e'); return J({ error: 'La clave no es correcta.' }, 401) }
      const t = hex(crypto.getRandomValues(new Uint8Array(32)));
      this.sql.exec('DELETE FROM sesiones WHERE vence<? OR k<>?', Date.now(), kh);
      this.sql.exec('INSERT INTO sesiones VALUES(?,?,?)', await sha(t), kh, Date.now() + SESION);
      return J({ ok: true }, 200, { 'set-cookie': `${GALLETA}=${t}; Path=/; Max-Age=${SESION / 1000}; Secure; HttpOnly; SameSite=Strict` });
    }
    const g = (req.headers.get('cookie') || '').match(new RegExp('(?:^|; )' + GALLETA + '=([0-9a-f]{64})'));
    const h = g && await sha(g[1]);
    if (!h || !this.sql.exec('SELECT 1 FROM sesiones WHERE h=? AND k=? AND vence>?', h, kh, Date.now()).toArray().length) return J({ error: 'sesion' }, 401);
    if (p === '/api/panel/salir' && m === 'POST') { this.sql.exec('DELETE FROM sesiones WHERE h=?', h); return J({ ok: true }, 200, { 'set-cookie': `${GALLETA}=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Strict` }) }
    if (p === '/api/panel/todo' && m === 'GET') return J({ reservas: this.todos('reservas'), salidas: this.todos('salidas'), pago: this.lee('config', 'pago') });
    const x = p.match(/^\/api\/panel\/(reservas|salidas|config)\/([a-z0-9_-]{1,140})$/i);
    if (!x || (x[1] === 'config' && x[2] !== 'pago')) return J({ error: 'No existe' }, 404);
    return this.escribe(x[1], x[2], m, b);
  }

  escribe(c, id, m, b) {
    const viejo = this.lee(c, id);
    if (m === 'DELETE') {
      if (c === 'salidas' && viejo && this.todos('reservas').some(r => clave(r) === clave(viejo))) return J({ error: 'Esta salida tiene reservas. Muévelas o elimínalas primero.' }, 409);
      this.sql.exec('DELETE FROM docs WHERE col=? AND id=?', c, id); return J({ ok: true });
    }
    if (m !== 'PUT' && m !== 'PATCH') return J({ error: 'No permitido' }, 405);
    if (m === 'PATCH' && !viejo) return J({ error: 'Esa reserva ya no existe.' }, 404);
    if (c === 'config') { this.pon(c, id, { texto: String(b.texto ?? '').slice(0, 2000) }); return J({ ok: true }) }
    const d = { ...(m === 'PATCH' ? viejo : {}), ...filtra(b, c === 'reservas' ? CAMPOS_R : CAMPOS_S) };
    if (!d.excursion || !/^\d{4}-\d\d-\d\d$/.test(d.fecha || '')) return J({ error: 'Faltan la excursión o la fecha.' }, 400);
    if (c === 'salidas') {
      if (!(d.cupo >= 1)) return J({ error: 'Falta el límite de cupos.' }, 400);
      d.cupo = Math.floor(d.cupo); const o = this.ocupados(d);
      if (d.cupo < o) return J({ error: `Ya hay ${o} personas confirmadas. El límite no puede ser menor.` }, 409);
      if (this.todos('salidas').some(s => s.id !== id && clave(s) === clave(d))) return J({ error: 'Esa salida ya existe.' }, 409);
    } else {
      if (!(d.personas >= 1) || !ESTADOS.includes(d.estado)) return J({ error: 'Revisa las personas y el estado.' }, 400);
      d.personas = Math.floor(d.personas);
      if (firme(d)) { const s = this.salida(d); if (s) { const q = s.cupo - this.ocupados(s, id); if (d.personas > q) return J({ error: `Quedan ${Math.max(0, q)} cupos y esta reserva es de ${d.personas}. Pásala a En espera o sube el cupo.` }, 409) } }
    }
    this.pon(c, id, d); return J({ ok: true });
  }

  reservar(b, ip) {
    const e = t => J({ error: t }, 400), dig = v => String(v || '').replace(/\D/g, '');
    const cod = txt(b.codigo, 12).toUpperCase(); if (!/^SER-[2-9A-Z]{5}$/.test(cod)) return e('Código inválido');
    if (b.reglas !== true) return e('Falta aceptar las reglas');
    const s = this.salida({ excursion: txt(b.excursion, 80), fecha: txt(b.fecha, 10) });
    if (!s || s.fecha < hoyRD()) return e('Esa salida no está disponible');
    const n = Math.floor(+b.personas); if (!(n >= 1 && n <= 60)) return e('Número de personas inválido');
    const nombre = txt(b.nombre, 80), tel = txt(b.telefono, 24); if (!nombre || dig(tel).length < 10) return e('Falta el nombre o el teléfono');
    const ac = (Array.isArray(b.acompanantes) ? b.acompanantes : []).slice(0, 59).map(a => { const x = txt(a?.n, 70), ed = a?.e; return x && x + (Number.isInteger(ed) && ed >= 0 && ed < 18 ? ` (${ed} años)` : '') }).filter(Boolean);
    if (ac.length !== n - 1) return e('Faltan nombres de acompañantes');
    const emer = txt(b.emergencia, 140); if (!emer) return e('Falta el contacto de emergencia');
    const libres = Math.max(0, s.cupo - this.ocupados(s)), ya = this.todos('reservas').find(r => r.codigo === cod);
    if (this.lleno('r:' + ip, 12, 36e5) || this.lleno('r', 200, 864e5)) return J({ error: 'Demasiadas solicitudes' }, 429);
    this.anota('r:' + ip); this.anota('r');
    const d = { codigo: cod, nombre, telefono: tel, excursion: s.excursion, fecha: s.fecha, parada: txt(b.parada, 100), personas: n, total: null, abonado: 0, estado: n > libres ? 'espera' : 'nueva', grupo: txt(b.grupo, 60), acompanantes: ac.join('\n'), emergencia: emer, salud: txt(b.salud, 400), fotos: b.fotos === true ? 'Sí' : 'No', nota: txt(b.nota, 600), creada: new Date().toISOString(), origen: 'web' };
    /* reenvío del mismo cliente: corrige su solicitud solo si sigue pendiente */
    if (ya) { if (dig(ya.telefono) !== dig(tel)) return J({ error: 'Código en uso' }, 409); if (ya.estado !== 'nueva' && ya.estado !== 'espera') return J({ ok: true, estado: 'recibida' }); d.creada = ya.creada; d.abonado = ya.abonado || 0; d.total = ya.total ?? null }
    this.pon('reservas', ya ? ya.id : cod.toLowerCase(), d);
    return J({ ok: true, estado: d.estado });
  }
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    /* la dirección gratis de Cloudflare y el www llevan siempre al dominio propio */
    if ((u.hostname.endsWith('.workers.dev') || u.hostname === 'www.serenitytoursrd.com') && !u.pathname.startsWith('/api/')) return new Response(null, { status: 301, headers: { location: 'https://serenitytoursrd.com' + u.pathname + u.search, 'cache-control': 'max-age=3600' } });
    if (u.pathname.startsWith('/api/')) {
      try { return await env.RESERVAS.get(env.RESERVAS.idFromName('principal')).fetch(req) }
      catch (e) { console.error(e?.message); return J({ error: 'No disponible' }, 500) }
    }
    const a = await env.ASSETS.fetch(req), r = new Response(a.body, a);
    if (!/^\/panel(\/|$)/.test(u.pathname)) return r;
    r.headers.set('cache-control', 'no-store'); r.headers.set('x-robots-tag', 'noindex, nofollow'); r.headers.set('x-frame-options', 'DENY'); r.headers.set('referrer-policy', 'no-referrer'); r.headers.set('x-content-type-options', 'nosniff');
    return r;
  }
};
