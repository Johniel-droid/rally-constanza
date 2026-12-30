/* Mensajes por servidores públicos (MQTT 3.1.1 sobre WebSocket seguro). Se usan varios a la vez: basta con que
   uno funcione en los dos lados. Lo que pasa por ellos va cifrado (ver sala.js); ellos solo ven bytes. */
export const SERVIDORES = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
  'wss://mqtt.eclipseprojects.io:443/mqtt',
];
const utf = (t) => new TextEncoder().encode(t);
const campo = (t) => {
  const b = utf(t);
  return [b.length >> 8, b.length & 255, ...b];
};
const paquete = (tipo, cuerpo) => {
  const l = [];
  let n = cuerpo.length;
  do {
    const b = n % 128;
    n >>= 7;
    l.push(n ? b | 128 : b);
  } while (n);
  const o = new Uint8Array(1 + l.length + cuerpo.length);
  o[0] = tipo;
  o.set(l, 1);
  o.set(cuerpo, 1 + l.length);
  return o;
};
/* un servidor; se reconecta solo hasta que se cierra */
export class Canal {
  constructor(url, tema, abre, llega) {
    Object.assign(this, { url, tema, abre, llega, listo: false, fin: false, espera: 1000, oido: 0 });
    this.conecta();
  }
  conecta() {
    if (this.fin) return;
    clearTimeout(this.t);
    let w;
    try {
      w = new WebSocket(this.url, 'mqtt');
    } catch (e) {
      return;
    }
    if (this.w) {
      this.w.onclose = this.w.onmessage = null;
      try {
        this.w.close();
      } catch (e) {}
    }
    this.w = w;
    this.listo = false;
    w.binaryType = 'arraybuffer';
    let resto = new Uint8Array(0);
    this.t = setTimeout(() => w.close(), 9000);
    const id =
      'rc' + [...crypto.getRandomValues(new Uint8Array(9))].map((x) => x.toString(16).padStart(2, '0')).join('');
    w.onopen = () => w.send(paquete(0x10, [...campo('MQTT'), 4, 2, 0, 60, ...campo(id)]));
    w.onclose = () => {
      if (this.w !== w) return;
      this.listo = false;
      clearInterval(this.p);
      clearTimeout(this.t);
      if (this.fin) return;
      this.t = setTimeout(() => this.conecta(), this.espera);
      this.espera = Math.min(15000, this.espera * 1.7);
    };
    w.onmessage = (e) => {
      this.oido = Date.now();
      const n = new Uint8Array(e.data),
        b = new Uint8Array(resto.length + n.length);
      b.set(resto);
      b.set(n, resto.length);
      let i = 0;
      for (;;) {
        let k = i + 1,
          l = 0,
          m = 1,
          x = 128;
        while (x & 128 && k < b.length) {
          x = b[k++];
          l += (x & 127) * m;
          m *= 128;
        }
        if (x & 128 || k + l > b.length) break;
        this.trata(b[i] >> 4, b.subarray(k, k + l));
        i = k + l;
      }
      resto = b.slice(i);
      if (resto.length > 65536) w.close();
    };
  }
  trata(tipo, c) {
    if (tipo === 2) {
      if (c[1]) return this.w.close();
      this.w.send(paquete(0x82, [0, 1, ...campo(this.tema), 0]));
    } else if (tipo === 9) {
      clearTimeout(this.t);
      this.listo = true;
      this.espera = 1000;
      clearInterval(this.p);
      this.p = setInterval(() => this.envia([0xc0, 0]), 20000);
      this.abre();
    } else if (tipo === 3) this.llega(c.slice(2 + c[0] * 256 + c[1]));
  }
  envia(b) {
    // si la red va atascada, mejor perder un mensaje que acumular atraso
    if (this.listo && this.w.readyState === 1 && this.w.bufferedAmount < 20000)
      try {
        this.w.send(new Uint8Array(b));
      } catch (e) {}
  }
  publica(tema, datos) {
    const t = campo(tema),
      c = new Uint8Array(t.length + datos.length);
    c.set(t);
    c.set(datos, t.length);
    this.envia(paquete(0x30, c));
  }
  despierta() {
    if (!this.listo || this.w.readyState !== 1 || Date.now() - this.oido > 25000) {
      this.espera = 1000;
      this.conecta();
    }
  }
  cierra() {
    this.fin = true;
    clearTimeout(this.t);
    clearInterval(this.p);
    try {
      this.w.close();
    } catch (e) {}
  }
}
