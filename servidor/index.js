/* Reservas de Serenity Tours & Travel.
   Público: GET /api/cupos, POST /api/reservar, /api/estado, /api/comprobante y /api/grupo.
   Privado (requiere la clave PANEL_CLAVE): /api/panel/*.
   No escribas aquí claves, datos de clientes ni cuentas: este repositorio es público. */
import { DurableObject } from 'cloudflare:workers';
import { rota, semana } from './fotos.js';

const J = (d, s = 200, h = {}) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...h } });
const norm = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const clave = r => (r.fecha || '') + '|' + norm(r.excursion);
const firme = r => r.estado === 'confirmada' || r.estado === 'realizada' || r.estado === 'verificar'; /* ocupan cupo */
const txt = (v, n) => String(v ?? '').replace(/[\u0000-\u001f;]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async t => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
const hoyRD = () => new Date(Date.now() - 4 * 36e5).toISOString().slice(0, 10);
const MIN = 12, SESION = 14 * 864e5, GALLETA = '__Host-serenity';
const ESTADOS = ['nueva', 'espera', 'verificar', 'confirmada', 'realizada', 'cancelada'];
const CAMPOS_R = { codigo: 20, nombre: 80, telefono: 24, excursion: 80, fecha: 10, parada: 100, personas: 0, total: 0, abonado: 0, estado: 12, grupo: 60, acompanantes: 5000, emergencia: 140, salud: 400, fotos: 3, nota: 600, creada: 30, recordado: 10, origen: 20, pv: 0, pvq: 0, pend_t: 30, pend_m: 0, wa_t: 30 };
const CAMPOS_S = { excursion: 80, fecha: 10, cupo: 0, deposito: 0, depfijo: 0, limite: 10, adulto: 0, pareja: 0, nino: 0, desde: 0, hasta: 0, bebe: 0, paradas: 2000, incluye: 3000, pv_precio: 0, pv_dep: 0, pv_cupos: 0, pv_desde: 10, pv_hasta: 10, wa_grupo: 200 };
/* enlace del grupo de WhatsApp: se escribe en el panel y solo lo ve quien ya mandó su comprobante. No lo pongas en el código. */
/* quiénes deben estar en el grupo: el titular y cada acompañante de 13 años o más. si: ya marcado */
const gente = r => {
  const l = String(r.acompanantes || '').split('\n').map(x => x.trim()).filter(Boolean), v = {}, ya = r.wa_l || [];
  while (l.length < (+r.personas || 1) - 1) l.push('Acompañante ' + (l.length + 1));
  return [r.nombre, ...l].filter(x => { const m = String(x).match(/\((\d{1,2}) años\)$/); return !m || +m[1] > 12 }).map(x => {
    const n = String(x || '').replace(/ \(\d{1,2} años\)$/, ''), b = norm(n), k = b + '#' + (v[b] = (v[b] || 0) + 1);
    return { n, k, si: !!r.wa_t || ya.includes(k) };
  });
};
const enlaceGrupo = t => { const m = String(t || '').match(/^(?:https?:\/\/)?chat\.whatsapp\.com\/(?:invite\/)?([A-Za-z0-9_-]{15,40})(?:[/?#].*)?$/); return m ? 'https://chat.whatsapp.com/' + m[1] : '' };
const mes = f => { const [, m, d] = f.split('-'); return +d + ' de ' + ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'][m - 1] };
const abierta = s => s.pv_precio != null && s.pv_cupos > 0 && (!s.pv_desde || hoyRD() >= s.pv_desde) && (!s.pv_hasta || hoyRD() <= s.pv_hasta);
/* edades escritas entre los acompañantes, y cuántos pagan como adultos: la preventa es solo para ellos */
const edadesDe = r => String(r.acompanantes || '').split('\n').map(x => x.match(/\((\d{1,2}) años\)/)).filter(Boolean).map(m => +m[1]);
const mayores = (s, r) => Math.max(0, (+r.personas || 0) - (s.hasta != null ? edadesDe(r).filter(e => e <= s.hasta).length : 0));
/* código de descuento: rebaja el precio normal de desc_n personas, que no gastan cupos de preventa */
const conDesc = (s, r) => Math.min(+r.desc_n || 0, mayores(s, r)), precioDesc = (s, r) => Math.round((s.adulto || 0) * (100 - (+r.desc_pct || 0)) / 100);
const adultos = (s, r) => mayores(s, r) - conDesc(s, r);
/* el staff viaja, pero no ocupa cupos de venta */
const asientos = r => (+r.personas || 0) - (r.staff ? Math.min(+r.desc_n || 0, +r.personas || 0) : 0);
const normCod = t => String(t ?? '').normalize('NFD').replace(/[^A-Za-z0-9]/g, '').toLowerCase().slice(0, 24);
const CAMPOS_C = { codigo: 24, nombre: 60, pct: 0, personas: 0, usos: 0, excursion: 80, hasta: 10, pausa: 0, staff: 0 };
/* precios con los que alguien apartó su cupo: si la salida cambia de precio, los suyos no cambian */
const TARIFA = ['adulto', 'pareja', 'nino', 'desde', 'hasta', 'bebe', 'deposito', 'depfijo', 'pv_precio', 'pv_dep'];
const suTarifa = (s, r) => s && r?.tar ? { ...s, ...r.tar } : s;
/* cupos de preventa: nunca más que los asientos que quedan */
const menorPv = (pv, libres) => Math.max(0, Math.min(pv, libres));
/* costo y depósito: mismas reglas que la web y el panel. pv: personas a precio de preventa, que reservan con pv_dep, o completo si pv_dep está vacío */
const cuentas = (s, r, pv = 0) => {
  s = suTarifa(s, r);
  const n = +r.personas || 0, ed = String(r.acompanantes || '').split('\n').map(x => x.match(/\((\d{1,2}) años\)/)).filter(Boolean).map(m => +m[1]);
  const hay = s.hasta != null, b = hay && s.desde != null ? ed.filter(e => e < s.desde).length : 0, k = hay ? ed.filter(e => e <= s.hasta).length - b : 0, a = n - k - b, g = conDesc(s, r), gp = precioDesc(s, r);
  let t = r.total ?? null;
  if (t == null && s.adulto != null && !(k && s.nino == null) && !(b && s.bebe == null)) { const q = s.pareja != null ? Math.floor(a / 2) : 0; t = q * (s.pareja || 0) + (a - 2 * q) * s.adulto + k * (s.nino || 0) + b * (s.bebe || 0) - pv * (s.adulto - s.pv_precio) - g * (s.adulto - gp) }
  let d = null; if (s.depfijo) { d = (n - b - pv - g) * s.depfijo + g * Math.min(s.depfijo, gp) + pv * (s.pv_dep ?? s.pv_precio ?? 0); if (t != null) d = Math.min(d, t) } else if (s.deposito && t != null) d = Math.ceil((t - pv * (s.pv_precio || 0)) * s.deposito / 100) + pv * (s.pv_dep ?? s.pv_precio ?? 0);
  if (s.limite && hoyRD() > s.limite && t != null) d = t;
  return { total: t, deposito: d };
};
const FOTO_MAX = 750000;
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
    this.sql.exec('CREATE TABLE IF NOT EXISTS fotos(id TEXT PRIMARY KEY, img BLOB, t INTEGER)');
    if (!this.lee('config', 'inicio')) ctx.storage.transactionSync(() => {
      this.pon('salidas', 'ballenas-jorobadas-samana-cayo-levantado_2027-02-28', SALIDA);
      for (const n of [1, 2]) this.pon('reservas', 'anotada-' + n, { codigo: '', nombre: `Reserva ${n} por completar`, telefono: '', excursion: SALIDA.excursion, fecha: SALIDA.fecha, parada: '', personas: 1, total: null, abonado: 0, estado: 'confirmada', grupo: '', acompanantes: '', emergencia: '', salud: '', fotos: 'No', nota: 'Anotada antes de activar el sistema. Completa nombre, teléfono, parada y lo que pagó.', creada: new Date().toISOString() });
      this.pon('config', 'inicio', { t: Date.now() });
    });
    /* preventa de Samaná: se carga una sola vez; después se edita en el panel */
    if (!this.lee('config', 'pv-samana')) ctx.storage.transactionSync(() => {
      const s = this.salida(SALIDA);
      if (s && s.pv_precio == null) { const { id, ...d } = s; this.pon('salidas', id, { ...d, pv_precio: 3600, pv_dep: 1000, pv_cupos: 8, pv_desde: '', pv_hasta: '2027-01-10' }) }
      this.pon('config', 'pv-samana', { t: Date.now() });
    });
  }
  lee(c, i) { const r = this.sql.exec('SELECT data FROM docs WHERE col=? AND id=?', c, i).toArray()[0]; return r ? JSON.parse(r.data) : null }
  pon(c, i, d) { this.sql.exec('INSERT INTO docs VALUES(?,?,?) ON CONFLICT(col,id) DO UPDATE SET data=excluded.data', c, i, JSON.stringify(d)) }
  todos(c) { return this.sql.exec('SELECT id,data FROM docs WHERE col=? ORDER BY id', c).toArray().map(r => ({ ...JSON.parse(r.data), id: r.id })) }
  ocupados(s, menos) { return this.todos('reservas').filter(r => firme(r) && r.id !== menos && clave(r) === clave(s)).reduce((a, r) => a + asientos(r), 0) }
  /* cupos de preventa que quedan: solo cuentan los que ya ocupan cupo */
  pvLibres(s, menos) { return s.pv_precio == null ? 0 : menorPv((s.pv_cupos || 0) - this.todos('reservas').filter(r => firme(r) && r.id !== menos && clave(r) === clave(s)).reduce((a, r) => a + (+r.pv || 0), 0), Math.max(0, (s.cupo || 0) - this.ocupados(s, menos))) }
  pvDe(s, r) { s = suTarifa(s, r); return !s || s.pv_precio == null ? 0 : firme(r) ? Math.min(+r.pv || 0, adultos(s, r)) : abierta(s) ? Math.min(adultos(s, r), this.pvLibres(s, r.id)) : 0 }
  conPv(s) { return { ...s, pv_libres: this.pvLibres(s), pv_abierta: abierta(s) } }
  salida(r) { return this.todos('salidas').find(s => clave(s) === clave(r)) }
  /* un código sirve si existe, no está en pausa ni vencido, es de esa excursión y le quedan usos */
  codigo(t, s, menos) {
    const id = normCod(t), c = id && this.lee('codigos', id);
    if (!c || c.pausa || (c.hasta && hoyRD() > c.hasta)) return { error: 'Ese código no existe o ya no está disponible' };
    if (c.excursion && c.excursion !== s.excursion) return { error: 'Ese código es para otra excursión' };
    if (this.todos('reservas').filter(r => r.estado !== 'cancelada' && r.id !== menos && normCod(r.desc) === id).length >= (c.usos || 1)) return { error: 'Ese código ya se usó' };
    return { codigo: c.codigo, pct: c.pct, personas: c.personas || 1, staff: c.staff ? 1 : 0 };
  }
  descuento(b, ip) {
    if (this.lleno('d:' + ip, 12, 36e5) || this.lleno('d', 200, 864e5)) return J({ error: 'Demasiados intentos. Escríbenos por WhatsApp.' }, 429);
    const s = this.salida({ excursion: txt(b.excursion, 80), fecha: txt(b.fecha, 10) }); if (!s) return J({ error: 'Esa salida no está disponible' }, 400);
    const c = this.codigo(b.descuento, s, txt(b.codigo, 12).toLowerCase()); if (c.error) { this.anota('d:' + ip); this.anota('d'); return J({ error: c.error }, 400) }
    return J({ ok: true, ...c });
  }
  /* true si se pasó del límite de intentos en la ventana */
  lleno(q, max, ms) { this.sql.exec('DELETE FROM intentos WHERE t<?', Date.now() - 864e5); return this.sql.exec('SELECT COUNT(*) n FROM intentos WHERE q=? AND t>?', q, Date.now() - ms).one().n >= max }
  anota(q) { this.sql.exec('INSERT INTO intentos VALUES(?,?)', q, Date.now()) }

  async fetch(req) {
    const u = new URL(req.url), p = u.pathname, m = req.method, ip = req.headers.get('cf-connecting-ip') || 'x';
    let b = {};
    if (m !== 'GET') {
      const o = req.headers.get('origin');
      if (!/^application\/json/.test(req.headers.get('content-type') || '') || (o && o !== u.origin)) return J({ error: 'No permitido' }, 403);
      const max = p === '/api/comprobante' ? 1100000 : 20000;
      if (+req.headers.get('content-length') > max) return J({ error: 'Demasiado largo' }, 413);
      const t = await req.text(); if (t.length > max) return J({ error: 'Demasiado largo' }, 413);
      try { b = JSON.parse(t || '{}') } catch { return J({ error: 'Datos inválidos' }, 400) }
      if (!b || typeof b !== 'object' || Array.isArray(b)) return J({ error: 'Datos inválidos' }, 400);
    }
    if (p === '/api/cupos' && m === 'GET') return J({ salidas: this.todos('salidas').filter(s => s.fecha >= hoyRD()).map(s => { const o = { ocupados: this.ocupados(s) }; for (const k in CAMPOS_S) if (k !== 'wa_grupo') o[k] = s[k] ?? null; return this.conPv(o) }) });
    if (p === '/api/reservar' && m === 'POST') return this.reservar(b, ip);
    if (p === '/api/descuento' && m === 'POST') return this.descuento(b, ip);
    if (p === '/api/estado' && m === 'POST') return this.consulta(b, ip);
    if (p === '/api/comprobante' && m === 'POST') return this.comprobante(b, ip);
    if (p === '/api/grupo' && m === 'POST') return this.grupo(b, ip);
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
    const f = p.match(/^\/api\/panel\/comprobante\/([a-z0-9_-]{1,140})$/i);
    if (f && m === 'GET') {
      const x = this.sql.exec('SELECT img FROM fotos WHERE id=?', f[1]).toArray()[0];
      return x ? new Response(x.img, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox" } }) : J({ error: 'No existe' }, 404);
    }
    if (p === '/api/panel/todo' && m === 'GET') this.limpia();
    if (p === '/api/panel/todo' && m === 'GET') return J({ reservas: this.todos('reservas').map(r => ({ ...r, wa_f: gente(r).filter(x => !x.si).map(x => x.n) })), salidas: this.todos('salidas').map(s => this.conPv(s)), codigos: this.todos('codigos'), pago: this.lee('config', 'pago') });
    const x = p.match(/^\/api\/panel\/(reservas|salidas|config|codigos)\/([a-z0-9_-]{1,140})$/i);
    if (!x || (x[1] === 'config' && x[2] !== 'pago')) return J({ error: 'No existe' }, 404);
    return this.escribe(x[1], x[2], m, b);
  }

  escribe(c, id, m, b) {
    const viejo = this.lee(c, id);
    if (m === 'DELETE') {
      if (c === 'salidas' && viejo && this.todos('reservas').some(r => clave(r) === clave(viejo))) return J({ error: 'Esta salida tiene reservas. Muévelas o elimínalas primero.' }, 409);
      this.sql.exec('DELETE FROM docs WHERE col=? AND id=?', c, id); if (c === 'reservas') this.sql.exec('DELETE FROM fotos WHERE id=? OR substr(id,1,?)=?', id, id.length + 2, id + '__'); return J({ ok: true });
    }
    if (m !== 'PUT' && m !== 'PATCH') return J({ error: 'No permitido' }, 405);
    if (m === 'PATCH' && !viejo) return J({ error: 'Esa reserva ya no existe.' }, 404);
    if (c === 'config') { this.pon(c, id, { texto: String(b.texto ?? '').slice(0, 2000) }); return J({ ok: true }) }
    if (c === 'codigos') {
      const d = { ...(m === 'PATCH' ? viejo : {}), ...filtra(b, CAMPOS_C) };
      if (m === 'PUT' && viejo) return J({ error: 'Ese código ya existe. Escribe otro.' }, 409);
      if (normCod(d.codigo) !== id || id.length < 6 || !/^[A-Z0-9-]+$/i.test(d.codigo)) return J({ error: 'El código debe tener 6 letras o números, o más.' }, 400);
      if (!(d.pct >= 1 && d.pct <= 100)) return J({ error: 'El descuento va de 1 a 100%.' }, 400);
      d.personas = Math.max(1, Math.floor(d.personas || 1)); d.usos = Math.max(1, Math.floor(d.usos || 1)); d.staff = d.staff ? 1 : 0; d.creado = viejo?.creado || new Date().toISOString();
      /* si el código pasa a staff o deja de serlo, sus reservas también */
      if (viejo && !!viejo.staff !== !!d.staff) for (const { id: x, ...r } of this.todos('reservas')) if (normCod(r.desc) === id) this.pon('reservas', x, { ...r, staff: d.staff });
      this.pon(c, id, d); return J({ ok: true });
    }
    const d = { ...(m === 'PATCH' ? viejo : {}), ...filtra(b, c === 'reservas' ? CAMPOS_R : CAMPOS_S) };
    if (c === 'reservas' && viejo?.comprobante) { d.comprobante = viejo.comprobante; d.monto = viejo.monto }
    if (c === 'reservas') { d.pv = viejo?.pv ?? null; d.pvq = viejo?.pvq ?? null; for (const k of ['desc', 'desc_pct', 'desc_n', 'staff', 'tar']) if (viejo?.[k] != null) d[k] = viejo[k]; if (!('wa_t' in b)) { delete d.wa_t; delete d.wa_l;
      if (viejo && clave(viejo) === clave(d)) {
        const igual = gente(viejo).map(x => x.k).join() === gente(d).map(x => x.k).join();
        if (viejo.wa_l) d.wa_l = viejo.wa_l;
        /* si cambian los viajeros, vuelve a faltar quien se agregó */
        if (viejo.wa_t) { if (igual) d.wa_t = viejo.wa_t; else { d.wa_l = gente(viejo).map(x => x.k); if (gente(d).every(x => x.si)) d.wa_t = viejo.wa_t } }
      } } }
    if (!d.excursion || !/^\d{4}-\d\d-\d\d$/.test(d.fecha || '')) return J({ error: 'Faltan la excursión o la fecha.' }, 400);
    if (c === 'salidas') {
      if (!(d.cupo >= 1)) return J({ error: 'Falta el límite de cupos.' }, 400);
      if (!('wa_grupo' in b) && viejo?.wa_grupo) d.wa_grupo = viejo.wa_grupo;
      if (d.wa_grupo && !(d.wa_grupo = enlaceGrupo(d.wa_grupo.trim()))) return J({ error: 'Ese enlace de grupo no es válido. Empieza con https://chat.whatsapp.com/' }, 400);
      d.cupo = Math.floor(d.cupo); const o = this.ocupados(d);
      if (d.pv_precio != null && (!(d.pv_cupos >= 1) || d.adulto == null || d.pv_precio > d.adulto || d.pv_dep > d.pv_precio)) return J({ error: 'Revisa la preventa: necesita cupos y un precio menor que el normal.' }, 400);
      if (d.cupo < o) return J({ error: `Ya hay ${o} personas confirmadas o apartadas. El límite no puede ser menor.` }, 409);
      if (this.todos('salidas').some(s => s.id !== id && clave(s) === clave(d))) return J({ error: 'Esa salida ya existe.' }, 409);
      /* cambió algún precio: los que ya apartaron se quedan con el que tenían */
      if (viejo && TARIFA.some(k => (viejo[k] ?? null) !== (d[k] ?? null))) {
        const t = Object.fromEntries(TARIFA.map(k => [k, viejo[k] ?? null]));
        for (const { id: x, ...r } of this.todos('reservas')) if (clave(r) === clave(viejo) && !r.tar && (firme(r) || (r.estado === 'espera' && r.comprobante))) this.pon('reservas', x, { ...r, tar: t });
      }
    } else {
      if (!(d.personas >= 1) || !ESTADOS.includes(d.estado)) return J({ error: 'Revisa las personas y el estado.' }, 400);
      d.personas = Math.floor(d.personas); if (d.tar && viejo && clave(viejo) !== clave(d)) delete d.tar;
      if (firme(d)) { const s = this.salida(d); if (s) { const q = s.cupo - this.ocupados(s, id); if (asientos(d) > q) return J({ error: `Quedan ${Math.max(0, q)} cupos y esta reserva ocupa ${asientos(d)}. Pásala a En espera o sube el cupo.` }, 409); d.pv = viejo && firme(viejo) && clave(viejo) === clave(d) ? Math.min(+viejo.pv || 0, adultos(s, d)) : this.pvDe(s, { ...d, id, estado: 'nueva' }) } } else d.pv = null;
    }
    this.pon(c, id, d); return J({ ok: true });
  }

  /* lo único que ve el cliente de su propia reserva */
  publico(r, s) {
    s = suTarifa(s, r);
    const o = { estado: r.estado, codigo: r.codigo, personas: r.personas, fecha: r.fecha, excursion: r.excursion };
    if (s && conDesc(s, r)) o.desc = { codigo: r.desc, pct: r.desc_pct, personas: conDesc(s, r), ahorro: conDesc(s, r) * (s.adulto - precioDesc(s, r)) };
    /* grupo de WhatsApp del viaje: solo para quien ya tiene su cupo apartado o confirmado */
    if (s?.wa_grupo && (r.estado === 'verificar' || r.estado === 'confirmada') && r.fecha >= hoyRD()) { o.grupo = s.wa_grupo; o.grupo_ok = !!r.wa_t; o.grupo_l = gente(r).map(({ n, si }) => ({ n, si })) }
    /* ya mandó el comprobante: cuánto pagó, cuánto falta y hasta cuándo */
    if (s && (r.estado === 'verificar' || r.estado === 'confirmada')) {
      const { total: t, deposito: dep } = cuentas(s, r, this.pvDe(s, r)), p = Math.max(+r.abonado || 0, +r.monto || 0);
      if (t == null) return o;
      const f = Math.max(0, t - p);
      return { ...o, total: t, pagado: p, falta: f, deposito: p ? null : dep, sube: r.estado === 'confirmada' && f > 0 && !r.pend_t, enviado: r.pend_t ? +r.pend_m || 0 : null, limite: s.limite || null, pago: f ? this.lee('config', 'pago')?.texto || '' : '' };
    }
    if (r.estado !== 'nueva' || !s) return o;
    if (asientos(r) > s.cupo - this.ocupados(s)) return { ...o, estado: 'espera' };
    const k = this.pvDe(s, r); return { ...o, ...cuentas(s, r, k), preventa: k, pv: k ? { precio: s.pv_precio, normal: s.adulto, hasta: s.pv_hasta || null, libres: this.pvLibres(s) } : null, pago: this.lee('config', 'pago')?.texto || '' };
  }
  suya(b) {
    const cod = txt(b.codigo, 12).toUpperCase(), t = String(b.telefono || '').replace(/\D/g, '').slice(-10);
    return t.length === 10 && cod ? this.todos('reservas').find(r => r.codigo === cod && String(r.telefono || '').replace(/\D/g, '').slice(-10) === t) : null;
  }
  consulta(b, ip) {
    if (this.lleno('c:' + ip, 40, 36e5)) return J({ error: 'Demasiados intentos. Prueba más tarde o escríbenos por WhatsApp.' }, 429);
    this.anota('c:' + ip); const r = this.suya(b);
    return r ? J({ ok: true, ...this.publico(r, this.salida(r)) }) : J({ error: 'No encontramos esa reserva. Revisa el código y el teléfono.' }, 404);
  }
  /* el cliente marca quiénes ya entraron al grupo; WhatsApp no permite comprobarlo desde aquí */
  grupo(b, ip) {
    if (this.lleno('g:' + ip, 150, 36e5)) return J({ error: 'Demasiados intentos. Prueba más tarde o escríbenos por WhatsApp.' }, 429);
    this.anota('g:' + ip); const r = this.suya(b), s = r && this.salida(r);
    if (!r) return J({ error: 'No encontramos esa reserva. Revisa el código y el teléfono.' }, 404);
    if (!this.publico(r, s).grupo) return J({ error: 'Esta reserva todavía no tiene grupo' }, 409);
    const { id, ...d } = r, l = gente(r);
    if (!Array.isArray(b.van) || b.van.length !== l.length) return J({ error: 'La lista de viajeros cambió. Recarga la página.' }, 409);
    if (!d.wa_t) { d.wa_l = l.filter((x, i) => b.van[i] === true).map(x => x.k); if (d.wa_l.length === l.length) d.wa_t = new Date().toISOString(); this.pon('reservas', id, d) }
    return J({ ok: true, ...this.publico({ ...d, id }, s) });
  }
  comprobante(b, ip) {
    if (this.lleno('f:' + ip, 25, 36e5) || this.lleno('f', 150, 864e5)) return J({ error: 'Demasiados intentos. Envíanos el comprobante por WhatsApp.' }, 429);
    this.anota('f:' + ip); this.anota('f'); const r = this.suya(b), s = r && this.salida(r);
    if (!r) return J({ error: 'No encontramos esa reserva. Revisa el código y el teléfono.' }, 404);
    if (!s || !['nueva', 'espera', 'verificar', 'confirmada'].includes(r.estado)) return J({ error: 'Esta reserva ya no espera un comprobante. Escríbenos por WhatsApp.' }, 409);
    const m = String(b.imagen || '').match(/^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/); if (!m) return J({ error: 'La imagen no es válida. Sube una captura o foto.' }, 400);
    let z; try { z = Uint8Array.from(atob(m[1]), c => c.charCodeAt(0)) } catch { return J({ error: 'La imagen no es válida.' }, 400) }
    if (z.length > FOTO_MAX || z.length < 500 || z[0] !== 0xff || z[1] !== 0xd8 || z[2] !== 0xff) return J({ error: 'La imagen no es válida o pesa demasiado.' }, 400);
    /* ya confirmada pero con dinero pendiente: el cupo no cambia, solo queda un pago por verificar */
    if (r.estado === 'confirmada') {
      const q = this.publico(r, s); if (!q.sube) return J({ error: r.pend_t ? 'Ya recibimos tu comprobante y lo estamos verificando' : 'Esta reserva no tiene pagos pendientes' }, 409);
      const { id, ...d } = r, x = id + '__' + Date.now().toString(36); d.pend_t = new Date().toISOString(); d.pend_m = b.monto === 'deposito' && q.deposito ? Math.min(q.deposito, q.falta) : q.falta; d.mas = [r.mas, x].filter(Boolean).join(',');
      this.ctx.storage.transactionSync(() => { this.sql.exec('INSERT INTO fotos VALUES(?,?,?)', x, z.buffer, Date.now()); this.pon('reservas', id, d) });
      return J({ ok: true, ...this.publico({ ...d, id }, s) });
    }
    const pv = this.pvDe(s, r), k = cuentas(s, r, pv), id = r.id, d = { ...r }; delete d.id;
    d.estado = asientos(r) <= s.cupo - this.ocupados(s, id) ? 'verificar' : 'espera'; d.pv = d.estado === 'verificar' ? pv : null; if ((+r.pvq || 0) > pv) d.nota = txt((r.nota ? r.nota + '. ' : '') + `Ojo: reservó viendo ${r.pvq} a precio de preventa y al subir el comprobante quedaban ${pv}`, 600); d.comprobante = new Date().toISOString(); d.monto = (b.monto === 'total' ? k.total : k.deposito) ?? null;
    this.ctx.storage.transactionSync(() => { this.sql.exec('INSERT INTO fotos VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET img=excluded.img,t=excluded.t', id, z.buffer, Date.now()); this.pon('reservas', id, d) });
    return J({ ok: true, ...this.publico({ ...d, id }, s) });
  }
  /* borra los comprobantes 15 días después del viaje */
  limpia() {
    const v = new Date(Date.now() - 4 * 36e5 - 15 * 864e5).toISOString().slice(0, 10);
    for (const { id } of this.sql.exec('SELECT id FROM fotos').toArray()) { const o = id.split('__')[0], r = this.lee('reservas', o); if (!r || r.fecha < v) { this.sql.exec('DELETE FROM fotos WHERE id=?', id); if (r) { r.comprobante = ''; r.mas = ''; this.pon('reservas', o, r) } } }
  }

  reservar(b, ip) {
    const e = t => J({ error: t }, 400), dig = v => String(v || '').replace(/\D/g, '');
    const cod = txt(b.codigo, 12).toUpperCase(); if (!/^SER-[2-9A-Z]{5}$/.test(cod)) return e('Código inválido');
    if (b.reglas !== true) return e('Falta aceptar las reglas');
    if (b.fotos !== true) return e('Falta autorizar las fotos y videos del viaje');
    const s = this.salida({ excursion: txt(b.excursion, 80), fecha: txt(b.fecha, 10) });
    if (!s || s.fecha < hoyRD()) return e('Esa salida no está disponible');
    if (s.pv_precio != null && s.pv_desde && hoyRD() < s.pv_desde) return e('Las reservas abren el ' + mes(s.pv_desde));
    const n = Math.floor(+b.personas); if (!(n >= 1 && n <= 60)) return e('Número de personas inválido');
    const nombre = txt(b.nombre, 80), tel = txt(b.telefono, 24); if (!nombre || dig(tel).length < 10) return e('Falta el nombre o el teléfono');
    const ac = (Array.isArray(b.acompanantes) ? b.acompanantes : []).slice(0, 59).map(a => { const x = txt(a?.n, 70), ed = a?.e; return x && x + (Number.isInteger(ed) && ed >= 0 && ed < 18 ? ` (${ed} años)` : '') }).filter(Boolean);
    if (ac.length !== n - 1) return e('Faltan nombres de acompañantes');
    if (s.desde != null && s.bebe == null && ac.some(a => { const x = a.match(/\((\d+) años\)$/); return x && +x[1] < s.desde })) return e(`La edad mínima para este viaje es ${s.desde} años`);
    const emer = txt(b.emergencia, 140); if (!emer) return e('Falta el contacto de emergencia');
    const libres = Math.max(0, s.cupo - this.ocupados(s)), ya = this.todos('reservas').find(r => r.codigo === cod);
    if (this.lleno('r:' + ip, 30, 36e5) || this.lleno('r', 200, 864e5)) return J({ error: 'Demasiadas solicitudes' }, 429);
    this.anota('r:' + ip); this.anota('r');
    const d = { codigo: cod, nombre, telefono: tel, excursion: s.excursion, fecha: s.fecha, parada: txt(b.parada, 100), personas: n, total: null, abonado: 0, estado: n > libres ? 'espera' : 'nueva', grupo: txt(b.grupo, 60), acompanantes: ac.join('\n'), emergencia: emer, salud: txt(b.salud, 400), fotos: b.fotos === true ? 'Sí' : 'No', nota: txt(b.nota, 600), creada: new Date().toISOString(), origen: 'web' };
    /* reenvío del mismo cliente: corrige su solicitud solo si sigue pendiente */
    if (ya) { if (dig(ya.telefono) !== dig(tel)) return J({ error: 'Código en uso' }, 409); if (ya.estado !== 'nueva' && ya.estado !== 'espera') return J({ ok: true, estado: 'recibida' }); d.creada = ya.creada; d.abonado = ya.abonado || 0; d.total = +ya.personas === n ? ya.total ?? null : null; if (ya.comprobante) { d.comprobante = ya.comprobante; d.monto = ya.monto } }
    if (normCod(b.descuento)) {
      if (this.lleno('d:' + ip, 12, 36e5)) return J({ error: 'Demasiados intentos con el código' }, 429);
      const c = this.codigo(b.descuento, s, ya?.id); if (c.error) { this.anota('d:' + ip); this.anota('d'); return e(c.error) }
      d.desc = c.codigo; d.desc_pct = c.pct; d.desc_n = c.personas; d.staff = c.staff; d.estado = asientos(d) > libres ? 'espera' : 'nueva';
      /* si el código cubre todo, no hay nada que pagar: el cupo queda confirmado */
      if (d.estado === 'nueva' && cuentas(s, d, this.pvDe(s, d)).total === 0) { d.estado = 'confirmada'; d.pv = 0 }
    }
    d.pvq = d.estado === 'nueva' ? this.pvDe(s, { ...d, id: ya?.id }) : 0;
    this.pon('reservas', ya ? ya.id : cod.toLowerCase(), d);
    return J({ ok: true, ...this.publico(d, s) });
  }
}

/* protección del navegador para todas las páginas */
const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' https://cloudflareinsights.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
const segura = r => { for (const [k, v] of [['content-security-policy', CSP], ['strict-transport-security', 'max-age=15552000'], ['x-frame-options', 'DENY'], ['x-content-type-options', 'nosniff'], ['referrer-policy', 'strict-origin-when-cross-origin'], ['permissions-policy', 'camera=(), microphone=(), geolocation=()']]) r.headers.set(k, v); return r };

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    /* la dirección gratis de Cloudflare y el www llevan siempre al dominio propio */
    if ((u.hostname.endsWith('.workers.dev') || u.hostname === 'www.serenitytoursrd.com') && !u.pathname.startsWith('/api/')) return new Response(null, { status: 301, headers: { location: 'https://serenitytoursrd.com' + u.pathname + u.search, 'cache-control': 'max-age=3600' } });
    if (/"scheme":"http"/.test(req.headers.get('cf-visitor') || '') && u.hostname === 'serenitytoursrd.com') return new Response(null, { status: 301, headers: { location: 'https://serenitytoursrd.com' + u.pathname + u.search } });
    if (u.pathname.startsWith('/api/')) {
      try { return await env.RESERVAS.get(env.RESERVAS.idFromName('principal')).fetch(req) }
      catch (e) { console.error(e?.message); return J({ error: 'No disponible' }, 500) }
    }
    /* tienda: siempre la versión más nueva, para que los precios nunca salgan viejos */
    if (/^\/tienda(\/|$)/.test(u.pathname)) { const a = await env.ASSETS.fetch(req), r = new Response(a.body, a); r.headers.set('cache-control', 'no-cache'); return segura(r) }
    /* portada: las fotos cambian cada semana, así que no se guarda la versión anterior */
    if (!/^\/panel(\/|$)/.test(u.pathname)) {
      const q = new Request(req); q.headers.delete('if-none-match'); q.headers.delete('if-modified-since');
      const a = await env.ASSETS.fetch(q), r = new Response(a.body, a); if (a.status !== 200) return segura(r);
      r.headers.delete('etag'); r.headers.delete('last-modified'); r.headers.set('cache-control', 'no-cache');
      return rota(segura(r), semana() + (+env.SEMANA || 0));
    }
    const a = await env.ASSETS.fetch(req), r = new Response(a.body, a);
    segura(r); r.headers.set('cache-control', 'no-store'); r.headers.set('x-robots-tag', 'noindex, nofollow'); r.headers.set('referrer-policy', 'no-referrer');
    return r;
  }
};
