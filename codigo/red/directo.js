/* Conexión directa entre los dos navegadores (WebRTC): menos espera que pasando por un servidor. Se acuerda con
   mensajes de la sala. La misma conexión lleva la voz: su sitio se aparta desde el principio, así que encender o apagar
   el micrófono no obliga a acordar nada de nuevo. Muchas redes de celular no la permiten; en ese caso la sala sigue por los servidores. */
const HIELO = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
const INTENTOS = 3;
export class Directo {
  constructor(anfitrion, manda, llega, voz = () => {}) {
    Object.assign(this, { anfitrion, manda, llega, voz, mic: null, n: 0, oido: 0, pc: null, dc: null });
  }
  get abierto() {
    return !!this.dc && this.dc.readyState === 'open';
  }
  /* abierto y con noticias recientes del otro lado */
  get vivo() {
    return this.abierto && performance.now() - this.oido < 2500;
  }
  nueva() {
    this.suelta();
    const pc = new RTCPeerConnection({ iceServers: HIELO }),
      dc = pc.createDataChannel('rally', { negotiated: true, id: 0, ordered: false, maxRetransmits: 0 });
    dc.binaryType = 'arraybuffer';
    dc.onmessage = (e) => {
      this.oido = performance.now();
      if (e.data instanceof ArrayBuffer) this.llega(new Uint8Array(e.data));
    };
    dc.onopen = () => (this.oido = performance.now());
    pc.ontrack = (e) => this.pc === pc && this.voz(e.track);
    this.pc = pc;
    this.dc = dc;
    return pc;
  }
  /* mi micrófono, o null para callar */
  habla(pista) {
    this.mic = pista;
    const t = this.pc && this.pc.getTransceivers && this.pc.getTransceivers()[0];
    if (t && t.sender) t.sender.replaceTrack(pista).catch(() => {});
  }
  /* la descripción sale completa, con todas las direcciones, para mandarla en un solo mensaje */
  async junta(pc) {
    if (pc.iceGatheringState !== 'complete')
      await new Promise((ya) => {
        const f = () => pc.iceGatheringState === 'complete' && ya();
        pc.addEventListener('icegatheringstatechange', f);
        setTimeout(ya, 2500);
      });
    return pc.localDescription.sdp;
  }
  async ofrece() {
    if (!this.anfitrion || typeof RTCPeerConnection === 'undefined' || this.n >= INTENTOS) return;
    const n = ++this.n;
    this.oferta = null;
    this.t0 = performance.now();
    try {
      const pc = this.nueva();
      if (pc.addTransceiver) pc.addTransceiver('audio', { direction: 'sendrecv' });
      this.habla(this.mic);
      await pc.setLocalDescription(await pc.createOffer());
      const sdp = await this.junta(pc);
      if (this.pc !== pc) return;
      this.oferta = { k: 'o', n, sdp };
      this.manda(this.oferta);
    } catch (e) {
      this.suelta();
    }
  }
  async recibe(m) {
    if (typeof m.sdp !== 'string' || m.sdp.length > 12000 || typeof RTCPeerConnection === 'undefined') return;
    try {
      if (m.k === 'o' && !this.anfitrion) {
        if (this.resp && this.resp.n === m.n) return this.manda(this.resp);
        if (this.haciendo === m.n) return;
        this.haciendo = m.n;
        const pc = this.nueva();
        await pc.setRemoteDescription({ type: 'offer', sdp: m.sdp });
        const t = pc.getTransceivers && pc.getTransceivers()[0];
        if (t) t.direction = 'sendrecv';
        this.habla(this.mic);
        await pc.setLocalDescription(await pc.createAnswer());
        const sdp = await this.junta(pc);
        if (this.pc !== pc) return;
        this.resp = { k: 'a', n: m.n, sdp };
        this.manda(this.resp);
      } else if (m.k === 'a' && this.anfitrion && m.n === this.n && this.pc && !this.pc.remoteDescription) {
        await this.pc.setRemoteDescription({ type: 'answer', sdp: m.sdp });
        this.oferta = null;
      }
    } catch (e) {}
  }
  /* una vez por segundo: insiste con la oferta o prueba de nuevo */
  cuida() {
    if (!this.anfitrion || this.abierto) return;
    if (this.oferta && this.pc && !this.pc.remoteDescription) this.manda(this.oferta);
    if (performance.now() - (this.t0 || -1e9) > 12000) this.ofrece();
  }
  envia(b) {
    if (this.abierto && this.dc.bufferedAmount < 20000)
      try {
        this.dc.send(b);
      } catch (e) {}
  }
  suelta() {
    if (this.pc)
      try {
        this.pc.close();
      } catch (e) {}
    if (this.pc) this.voz(null);
    this.pc = this.dc = null;
  }
  reinicia() {
    this.suelta();
    this.n = 0;
    this.t0 = -1e9;
    this.oferta = this.resp = this.haciendo = null;
  }
}
