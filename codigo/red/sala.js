import { Directo } from './directo.js';
import { Canal, SERVIDORES } from './mqtt.js';

/* ═════════ SALA PARA VARIOS ═════════
   La clave de la sala va detrás del # del enlace, que el navegador nunca manda a ningún servidor. De ella salen la
   dirección de los mensajes y el cifrado (AES-GCM). Todo lo que se envía es «cómo estoy ahora», así que un mensaje
   perdido o repetido no estropea nada: el siguiente lo corrige.
   Cabecera de cada mensaje: tipo (1 texto, 2 posición), quién lo manda y su número.

   Todos escuchan la misma dirección. Uno manda (el jefe: quien creó la sala): decide quién entra, en qué pista se corre
   y cuándo se sale, y su reloj es el de todos. Si se va, sigue el siguiente de la lista. `era` cuenta los relevos. */
export const MAXIMO = 4;
const CALLADO = 6000; // ms sin noticias para decir que no hay conexión
/* Salir un momento a WhatsApp a mandar el enlace deja callado al celular: eso no puede costar el puesto ni el mando */
const GUARDA = 90000; // ms que se le guarda el puesto a quien se cayó
const HEREDA = 45000; // ms sin noticias del jefe para que siga otro
const CEDE = 20000; // ms: con la sala llena, el puesto de quien lleva callado más que esto es para quien llega
const utf = (t) => new TextEncoder().encode(t);
const huella = async (t) => new Uint8Array(await crypto.subtle.digest('SHA-256', utf(t)));
const hex = (b) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
export const claveNueva = () =>
  [...crypto.getRandomValues(new Uint8Array(16))].map((x) => LETRAS[x % LETRAS.length]).join('');
const MANDO = 'rally-mando';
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
  /* al: { mio() → lo que digo de mí, estado(p, m), foto(p, vista), llega(p), adios(p), cambio(), llena(), mando(), fuera() } */
  constructor(clave, jefe, al) {
    this.yo = persona();
    Object.assign(this, {
      clave,
      al,
      fin: false,
      n: 0,
      desfase: 0,
      ecos: [],
      listo: false,
      gente: new Map(),
      sordos: {},
    });
    Object.assign(this, { era: jefe ? 1 : 0, jefe: jefe ? this.yo : 0, mesa: jefe ? [this.yo] : [], sale: 0 });
    this.id = crypto.getRandomValues(new Uint32Array(1))[0] || 1;
    this.canales = [];
    if (jefe) {
      this.listo = true;
      this.recuerda();
    }
    this.prepara();
  }
  /* si el jefe recarga la página sigue con el mismo reloj y la misma lista */
  recuerda() {
    try {
      const g = JSON.parse(sessionStorage.getItem(MANDO));
      if (g && g.clave === this.clave && g.era > 0 && Number.isFinite(g.desfase) && Array.isArray(g.mesa)) {
        this.era = g.era;
        this.desfase = g.desfase;
        this.mesa = g.mesa.filter((y) => Number.isInteger(y)).slice(0, MAXIMO);
        if (!this.mesa.includes(this.yo)) this.mesa = [this.yo];
      }
    } catch (e) {}
    this.vistoEn = Object.fromEntries(this.mesa.map((y) => [y, performance.now()]));
    this.apunta();
  }
  apunta() {
    try {
      if (this.anfitrion)
        sessionStorage.setItem(
          MANDO,
          JSON.stringify({ clave: this.clave, era: this.era, desfase: this.desfase, mesa: this.mesa }),
        );
      else sessionStorage.removeItem(MANDO);
    } catch (e) {}
  }
  async prepara() {
    this.k = await crypto.subtle.importKey('raw', await huella('rally clave ' + this.clave), 'AES-GCM', false, [
      'encrypt',
      'decrypt',
    ]);
    this.tema = 'rally-constanza/' + hex((await huella('rally mesa ' + this.clave)).slice(0, 16));
    if (this.fin) return;
    this.canales = SERVIDORES.map(
      (u) =>
        new Canal(
          u,
          this.tema,
          () => {
            this.empuja();
            this.al.cambio();
          },
          (b) => this.descifra(b),
        ),
    );
    this.reloj = setInterval(() => this.late(), 1000);
  }
  get anfitrion() {
    return this.jefe === this.yo;
  }
  get enlinea() {
    return this.canales.some((c) => c.listo);
  }
  con(p) {
    return !!p && performance.now() - p.visto < CALLADO;
  }
  /* ms desde la última noticia de alguien de la lista */
  callado(y) {
    const p = this.gente.get(y);
    return performance.now() - (p ? p.visto : (this.vistoEn && this.vistoEn[y]) || 0);
  }
  /* los demás, en el orden de la sala */
  get lista() {
    return this.mesa.map((y) => this.gente.get(y)).filter(Boolean);
  }
  get vivos() {
    return this.lista.filter((p) => this.con(p));
  }
  get conectado() {
    return this.vivos.length > 0;
  }
  get dentro() {
    return this.mesa.includes(this.yo);
  }
  /* reloj común, en ms: el del jefe. Es la hora del equipo, así que recargar la página no lo mueve */
  ahora() {
    return performance.timeOrigin + performance.now() + this.desfase;
  }
  get sincronizado() {
    return this.anfitrion || this.listo;
  }
  /* todos por el camino directo */
  get directa() {
    const l = this.vivos;
    return l.length > 0 && l.every((p) => p.dir.vivo);
  }
  late() {
    if (this.fin) return;
    const hoy = performance.now();
    this.empuja();
    const j = this.gente.get(this.jefe);
    if (!this.anfitrion && j) this.texto({ k: 'p', t: hoy }, j.id);
    for (const p of this.lista) if (this.con(p)) p.dir.cuida();
    if (this.anfitrion) {
      // el puesto de quien se cayó se guarda un rato, por si recargó la página
      const fuera = this.mesa.filter((y) => y !== this.yo && this.callado(y) > GUARDA);
      if (fuera.length) this.saca(fuera);
    } else if (this.dentro && this.enlinea) {
      const sinJefe = j ? hoy - j.visto : hoy - (this.vistoJefe || hoy);
      if (sinJefe > HEREDA) this.hereda();
    }
    const v = this.vivos.map((p) => p.yo).join();
    if (v !== this.antes) {
      this.antes = v;
      this.al.cambio();
    }
  }
  /* el jefe no está: sigue el primero de la lista que quede */
  hereda() {
    const l = this.mesa.filter((y) => y !== this.jefe && (y === this.yo || this.con(this.gente.get(y))));
    if (l[0] !== this.yo) return;
    this.vistoEn = Object.fromEntries(this.mesa.map((y) => [y, performance.now() - HEREDA]));
    this.era++;
    this.jefe = this.yo;
    this.listo = true;
    this.apunta();
    this.al.mando();
    this.empuja();
  }
  saca(l) {
    this.mesa = this.mesa.filter((y) => !l.includes(y));
    this.apunta();
    this.limpia();
    this.empuja();
  }
  /* olvida a quien ya no está en la lista */
  limpia() {
    for (const [y, p] of this.gente)
      if (!this.mesa.includes(y)) {
        this.gente.delete(y);
        p.dir.suelta();
        this.al.adios(p);
      }
  }
  /* el jefe despide a alguien; no puede volver a entrar a esta sala */
  echa(y) {
    const p = this.gente.get(y);
    if (!this.anfitrion || !p) return;
    this.sordos[y] = 1;
    this.texto({ k: 'fuera' }, p.id);
    this.saca([y]);
  }
  /* dice cómo estoy */
  empuja() {
    if (this.fin) return;
    this.texto({
      k: 'e',
      yo: this.yo,
      era: this.era,
      jefe: this.jefe,
      vivos: this.vivos.length,
      ...(this.anfitrion ? { mesa: this.mesa } : {}),
      ...this.al.mio(),
    });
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
    for (const q of this.canales) q.publica(this.tema, o);
  }
  /* a todos, o solo a `para` */
  texto(m, para) {
    if (this.fin) return;
    const b = this.sobre(1, utf(JSON.stringify(para ? { ...m, para } : m)));
    for (const p of this.gente.values()) if (!para || p.id === para) p.dir.envia(b);
    this.cifra(b);
  }
  /* mi micrófono, para todos los que tengan camino directo */
  microfono(t) {
    this.mic = t;
    for (const p of this.gente.values()) p.dir.habla(t);
  }
  /* posición del vehículo: por el camino directo a quien se pueda; si alguien no lo tiene, también por los servidores,
     donde un solo envío les llega a todos */
  foto(datos) {
    const l = this.vivos;
    if (this.fin || !l.length) return;
    const b = this.sobre(2, datos),
      hoy = performance.now();
    for (const p of l) p.dir.envia(b);
    if (this.directa || hoy - this.sale < (l.length > 1 ? 95 : 78)) return;
    this.sale = hoy;
    this.cifra(b);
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
  quien(id) {
    for (const p of this.gente.values()) if (p.id === id) return p;
    return null;
  }
  abre(b) {
    if (this.fin || b.length < 10) return;
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength),
      tipo = b[0],
      id = v.getUint32(1),
      n = v.getUint32(5),
      hoy = performance.now();
    if (id === this.id) return; // mi propio eco
    let p = this.quien(id);
    if (tipo === 2) {
      if (!p || n <= p.nF) return;
      p.nF = n;
      p.visto = hoy;
      return this.al.foto(p, new DataView(b.buffer, b.byteOffset + 9, b.byteLength - 9));
    }
    if (tipo !== 1) return;
    let m;
    try {
      m = JSON.parse(new TextDecoder().decode(b.subarray(9)));
    } catch (e) {
      return;
    }
    if (!m || typeof m !== 'object' || (m.para && m.para !== this.id)) return;
    if (m.k === 'llena') return this.dentro && this.jefe ? undefined : this.al.llena();
    if (m.k === 'fuera') return p && p.yo === this.jefe ? this.al.fuera() : undefined;
    if (m.k === 'e') {
      if (!this.recibe(m, id, p)) return;
      p = this.gente.get(m.yo);
    }
    if (!p || n <= p.nT) return;
    p.nT = n;
    p.visto = hoy;
    if (m.k === 'e') this.al.estado(p, m);
    else if (m.k === 'p') this.texto({ k: 'q', t: m.t, u: this.ahora() }, id);
    else if (m.k === 'q' && p.yo === this.jefe && Number.isFinite(m.t) && Number.isFinite(m.u)) {
      const ida = hoy - m.t;
      if (ida < 0 || ida > 10000) return;
      this.ecos.push({ ida, d: m.u - performance.timeOrigin - (m.t + hoy) / 2 });
      if (this.ecos.length > 20) this.ecos.shift();
      this.desfase = this.ecos.reduce((a, e) => (e.ida < a.ida ? e : a)).d;
      if (this.ecos.length > 2) this.listo = true;
    } else if (m.k === 'o' || m.k === 'a') p.dir.recibe(m);
    else if (m.k === 'chao') this.despide(p);
  }
  /* «cómo estoy» de otro: ¿manda él?, ¿está en la sala? Devuelve si se le hace caso */
  recibe(m, id, p) {
    const y = m.yo,
      ent = (x) => Number.isInteger(x) && x >= 0 && x < 2 ** 32;
    if (!ent(y) || !y || y === this.yo || !ent(m.era) || !ent(m.jefe) || this.sordos[y]) return false;
    const manda = m.jefe === y;
    if (manda) {
      const mesa = Array.isArray(m.mesa) ? [...new Set(m.mesa.filter(ent))].slice(0, MAXIMO) : [];
      if (this.anfitrion) {
        // dos jefes, tras un corte de red: queda el que tiene más gente; si empatan, el del último relevo
        const yo = [this.vivos.filter((q) => q.yo !== y).length, this.era, -this.yo],
          el = [ent(m.vivos) ? m.vivos - (this.con(this.gente.get(y)) ? 1 : 0) : 0, m.era, -y],
          i = yo.findIndex((x, j) => x !== el[j]);
        if (yo[i] > el[i]) {
          if (this.era <= m.era) {
            this.era = m.era + 1;
            this.apunta();
          }
          this.empuja();
        } else {
          this.jefe = y;
          this.era = m.era;
          this.ecos = [];
          this.apunta();
          this.al.mando();
        }
      }
      if (!this.anfitrion) {
        const j = this.gente.get(this.jefe);
        if (this.jefe !== y && this.con(j) && m.era <= this.era) return false;
        if (this.jefe !== y && this.con(j) && !this.mesa.includes(y)) return false;
        if (this.jefe === y && m.era < this.era) return false;
        if (this.jefe !== y) this.ecos = [];
        this.jefe = y;
        this.era = m.era;
        this.vistoJefe = performance.now();
        // al jefe que recarga se le pudo perder la lista: hasta que me vuelva a anotar, sigo con la mía
        if (mesa.includes(this.yo) || !this.dentro) {
          this.mesa = mesa;
          this.limpia();
        }
        if (!this.mesa.includes(y)) this.mesa = [y, ...this.mesa].slice(0, MAXIMO);
      }
    } else if (!this.anfitrion && y === this.jefe && m.era >= this.era && m.jefe) {
      // mi jefe reconoce a otro
      this.era = m.era;
      this.ecos = [];
      if (m.jefe !== this.yo) this.jefe = m.jefe;
      else if (this.yo < y) {
        // cada uno cree que manda el otro: lo toma el de número menor
        this.era++;
        this.jefe = this.yo;
        this.apunta();
        this.al.mando();
      }
    }
    if (this.anfitrion && !this.mesa.includes(y)) {
      if (m.jefe === this.yo && m.era > this.era) this.era = m.era;
      if (this.mesa.length >= MAXIMO) {
        // con la sala llena, el puesto de quien se cayó es para quien llega
        const cae = this.mesa.find((q) => q !== this.yo && this.callado(q) > CEDE);
        if (!cae) {
          this.texto({ k: 'llena' }, id);
          return false;
        }
        this.mesa = this.mesa.filter((q) => q !== cae);
        this.limpia();
      }
      this.mesa.push(y);
      this.apunta();
    }
    if (!this.mesa.includes(y)) return false;
    if (!p) {
      const a = this.gente.get(y);
      if (a) a.dir.suelta();
      p = { yo: y, id, visto: performance.now(), nT: 0, nF: 0 };
      p.dir = new Directo(
        this.yo < y,
        (x) => this.texto(x, p.id),
        (b) => this.abre(b),
        (t) => this.al.voz && this.al.voz(p, t),
      );
      p.dir.habla(this.mic || null);
      this.gente.set(y, p);
      if (y === this.jefe) this.ecos = [];
      this.al.llega(p, !!a);
      this.empuja();
    }
    return true;
  }
  despide(p) {
    const era = p.yo === this.jefe;
    this.mesa = this.mesa.filter((y) => y !== p.yo);
    if (this.anfitrion) this.apunta();
    this.limpia();
    if (era) {
      if (this.mesa[0] === this.yo) this.hereda();
      else this.vistoJefe = performance.now();
    } else if (this.anfitrion) this.empuja();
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
    try {
      sessionStorage.removeItem(MANDO);
    } catch (e) {}
    // un momento para que salga la despedida
    setTimeout(() => {
      this.canales.forEach((c) => c.cierra());
      for (const p of this.gente.values()) p.dir.suelta();
    }, 400);
  }
}
