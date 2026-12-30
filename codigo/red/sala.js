import { Directo } from './directo.js';
import { Canal, SERVIDORES } from './mqtt.js';

/* ═════════ SALA PARA DOS ═════════
   La clave de la sala va detrás del # del enlace, que el navegador nunca manda a ningún servidor. De ella salen la
   dirección de los mensajes y el cifrado (AES-GCM). Todo lo que se envía es «cómo estoy ahora», así que un mensaje
   perdido o repetido no estropea nada: el siguiente lo corrige.
   Cabecera de cada mensaje: tipo (1 texto, 2 posición), quién lo manda y su número. */
const CALLADO = 6000; // ms sin noticias para decir que no hay conexión
const utf = (t) => new TextEncoder().encode(t);
const huella = async (t) => new Uint8Array(await crypto.subtle.digest('SHA-256', utf(t)));
const hex = (b) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
export const claveNueva = () =>
  [...crypto.getRandomValues(new Uint8Array(16))].map((x) => LETRAS[x % LETRAS.length]).join('');
export const claveBuena = (t) => typeof t === 'string' && /^[A-Za-z0-9]{16}$/.test(t);

/* la misma pestaña recargada es la misma persona: recupera su puesto al momento */
let yo = 0;
const persona = () => {
  if (yo) return yo;
  try {
    yo = +sessionStorage.getItem('rally-persona') || 0;
  } catch (e) {}
  yo = yo || crypto.getRandomValues(new Uint32Array(1))[0] || 1;
  try {
    sessionStorage.setItem('rally-persona', yo);
  } catch (e) {}
  return yo;
};

export class Sala {
  /* al: { mio() → lo que digo de mí, estado(m), foto(vista), cambio(), adios(), llena() } */
  constructor(clave, anfitrion, al) {
    Object.assign(this, { clave, anfitrion, al, fin: false, n: 0, otro: null, desfase: 0, ecos: [], ultimo: {} });
    this.id = crypto.getRandomValues(new Uint32Array(1))[0] || 1;
    this.canales = [];
    this.dir = new Directo(
      anfitrion,
      (m) => this.texto(m),
      (b) => this.abre(b),
    );
    this.prepara();
  }
  async prepara() {
    this.k = await crypto.subtle.importKey('raw', await huella('rally clave ' + this.clave), 'AES-GCM', false, [
      'encrypt',
      'decrypt',
    ]);
    const tema = async (q) => 'rally-constanza/' + hex((await huella('rally ' + q + ' ' + this.clave)).slice(0, 16)),
      casa = await tema('casa'),
      visita = await tema('visita');
    if (this.fin) return;
    this.para = this.anfitrion ? visita : casa;
    this.canales = SERVIDORES.map(
      (u) =>
        new Canal(
          u,
          this.anfitrion ? casa : visita,
          () => {
            this.empuja();
            this.al.cambio();
          },
          (b) => this.descifra(b),
        ),
    );
    this.reloj = setInterval(() => this.late(), 1000);
  }
  get enlinea() {
    return this.canales.some((c) => c.listo);
  }
  get conectado() {
    return !!this.otro && performance.now() - this.otro.visto < CALLADO;
  }
  /* reloj común: el de quien creó la sala, en ms */
  ahora() {
    return performance.now() + this.desfase;
  }
  get sincronizado() {
    return this.anfitrion || this.ecos.length > 2;
  }
  get espera() {
    return this.ecos.length ? Math.round(Math.min(...this.ecos.map((e) => e.ida)) / 2) : null;
  }
  late() {
    if (this.fin) return;
    this.empuja();
    if (this.otro) {
      this.texto({ k: 'p', t: performance.now() });
      if (this.conectado) this.dir.cuida();
      if (this.conectado !== this.antes) {
        this.antes = this.conectado;
        this.al.cambio();
      }
    }
  }
  /* dice cómo estoy */
  empuja() {
    if (this.anfitrion && !this.otro) return;
    this.texto({ k: 'e', yo: persona(), ...this.al.mio() });
  }
  sobre(tipo, datos) {
    const b = new Uint8Array(9 + datos.length),
      v = new DataView(b.buffer);
    b[0] = tipo;
    v.setUint32(1, this.id);
    v.setUint32(5, ++this.n);
    b.set(datos, 9);
    return b;
  }
  async cifra(b) {
    if (!this.k) return;
    const iv = crypto.getRandomValues(new Uint8Array(12)),
      c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.k, b)),
      o = new Uint8Array(12 + c.length);
    o.set(iv);
    o.set(c, 12);
    for (const q of this.canales) q.publica(this.para, o);
  }
  texto(m, para) {
    if (this.fin) return;
    if (this.anfitrion) m = { ...m, para: para || (this.otro && this.otro.id) };
    const b = this.sobre(1, utf(JSON.stringify(m)));
    this.dir.envia(b);
    this.cifra(b);
  }
  /* posición del vehículo: por el camino directo si está vivo; si no, también por los servidores */
  foto(datos) {
    if (this.fin || !this.otro) return;
    const b = this.sobre(2, datos);
    this.dir.envia(b);
    if (!this.dir.vivo) this.cifra(b);
  }
  async descifra(b) {
    if (b.length < 38 || b.length > 20000) return;
    let c;
    try {
      c = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, this.k, b.slice(12));
    } catch (e) {
      return; // no es de esta sala
    }
    this.abre(new Uint8Array(c));
  }
  abre(b) {
    if (this.fin || b.length < 10) return;
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength),
      tipo = b[0],
      id = v.getUint32(1),
      n = v.getUint32(5),
      hoy = performance.now();
    if (tipo === 2) {
      if (!this.otro || id !== this.otro.id || n <= (this.ultimo[2] || 0)) return;
      this.ultimo[2] = n;
      this.otro.visto = hoy;
      return this.al.foto(new DataView(b.buffer, b.byteOffset + 9, b.byteLength - 9));
    }
    if (tipo !== 1) return;
    let m;
    try {
      m = JSON.parse(new TextDecoder().decode(b.subarray(9)));
    } catch (e) {
      return;
    }
    if (!m || typeof m !== 'object') return;
    if (!this.anfitrion && m.para !== this.id) return;
    if (m.k === 'llena') return this.al.llena();
    if (!this.otro || this.otro.id !== id) {
      if (m.k !== 'e') return;
      // con la sala ocupada, quien llega de más recibe aviso; si el de antes ya no está, ocupa su puesto
      if (this.otro && this.conectado && this.otro.yo !== m.yo)
        return this.anfitrion ? this.texto({ k: 'llena' }, id) : undefined;
      this.otro = { id, yo: m.yo, visto: hoy };
      this.ultimo = {};
      this.ecos = [];
      this.dir.reinicia();
      this.al.llega();
      this.empuja();
    }
    if (n <= (this.ultimo[1] || 0)) return;
    this.ultimo[1] = n;
    this.otro.visto = hoy;
    if (m.k === 'e') this.al.estado(m);
    else if (m.k === 'p') this.texto({ k: 'q', t: m.t, u: hoy });
    else if (m.k === 'q' && Number.isFinite(m.t) && Number.isFinite(m.u)) {
      const ida = hoy - m.t;
      if (ida < 0 || ida > 10000) return;
      this.ecos.push({ ida, d: m.u - (m.t + hoy) / 2 });
      if (this.ecos.length > 20) this.ecos.shift();
      if (!this.anfitrion) this.desfase = this.ecos.reduce((a, e) => (e.ida < a.ida ? e : a)).d;
    } else if (m.k === 'o' || m.k === 'a') this.dir.recibe(m);
    else if (m.k === 'chao') {
      this.otro = null;
      this.dir.reinicia();
      this.al.adios();
    }
  }
  despierta() {
    this.canales.forEach((c) => c.despierta());
    this.late();
  }
  cierra() {
    if (this.fin) return;
    this.texto({ k: 'chao' });
    this.fin = true;
    clearInterval(this.reloj);
    // un momento para que salga la despedida
    setTimeout(() => {
      this.canales.forEach((c) => c.cierra());
      this.dir.suelta();
    }, 400);
  }
}
