import { coarse } from '../nucleo/mate.js';
import { save, sv } from '../nucleo/guardado.js';

/* ═════════ QUÉ EQUIPO ES ═════════
   Por el nombre de la gráfica se sabe más o menos con qué calidad empezar; después se mide de verdad (calidad.js).
   Niveles: 5 Máxima, 0 Alta, 1 Media, 2 Fluida, 3 Ligera, 4 Mínima. */
const leer = () => {
  try {
    // en un lienzo aparte: hay que saberlo antes de pedir el de verdad
    const g = document.createElement('canvas').getContext('webgl'),
      e = g.getExtension('WEBGL_debug_renderer_info'),
      n = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER) || ''),
      x = g.getExtension('WEBGL_lose_context');
    if (x) x.loseContext();
    return n;
  } catch (e) {
    return '';
  }
};
export const GPU = leer();
/* de más específico a menos: el primero que coincide manda */
const TABLA = [
  [/swiftshader|llvmpipe|softpipe|basic render|software/i, 4],
  // computadoras
  [
    /RTX|GTX 1(0[678]0|6[56]0)|GTX (9[78]0|TITAN)|Radeon.*RX (5[67]|6|7|9)\d{2}|Radeon Pro|Arc.*A[57]\d0|Apple M\d.*(Pro|Max|Ultra)/i,
    5,
  ],
  [/Apple M\d|GTX|Radeon.*RX|Quadro|Arc|Radeon (7[468]0M|8[0-9]0M)/i, 0],
  [/Iris|MX\d{3}|Radeon.*(Vega|6[68]0M|Graphics)|UHD Graphics 7[37]0|GeForce/i, 1],
  [/UHD|HD Graphics (5[2-9]|6)\d\d?/i, 2],
  [/Intel|HD Graphics|Radeon/i, 3],
  // celulares y tabletas
  [/Adreno.*(7[4-9]|8)\d|Immortalis|Mali-G(7[12]\d|[89]\d\d)|Xclipse 9[4-9]/i, 0],
  [/Adreno.*(6[4-9]|7[0-3])\d|Mali-G(7[78]|6[15]\d)|Xclipse|Apple GPU/i, 1],
  [/Adreno.*(6[1-3])\d|Mali-G(7[1-6]|68|57)|PowerVR B/i, 2],
  [/Adreno.*5\d\d|Mali-G5|Mali-G3|PowerVR/i, 3],
  [/Adreno|Mali|Tegra|VideoCore|Vivante/i, 4],
];
export const estimar = (
  gpu = GPU,
  nucleos = navigator.hardwareConcurrency || 4,
  memoria = navigator.deviceMemory || 8,
) => {
  const f = TABLA.find((q) => q[0].test(gpu));
  let q = f ? f[1] : coarse ? 2 : 1;
  // poca memoria o pocos núcleos: un escalón menos, aunque la gráfica sea buena
  if ((memoria <= 3 || nucleos <= 2) && q !== 4) q = q === 5 ? 0 : q + 1;
  return q;
};
/* el nombre como lo conoce la gente: «Intel Iris Xe» y no «ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x46A8) Direct3D11…)» */
export const nombreGpu = (g = GPU) => {
  const m = /^ANGLE \((?:[^,]*, )?(.*?)(?:,.*)?\)$/.exec(g),
    t = (m ? m[1] : g)
      .replace(/ANGLE Metal Renderer: /i, '')
      .replace(/\((R|TM|0x[0-9a-f]+)\)/gi, '')
      .replace(/\b(Direct3D|D3D|vs_|OpenGL|Vulkan|Mesa).*$/i, '')
      .replace(/\bGraphics\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
  return t.length > 2 && t.length < 40 ? t : '';
};
/* si cambia la gráfica o la pantalla, se vuelve a medir desde cero */
export const claveEquipo = () =>
  [GPU, Math.max(screen.width, screen.height), Math.min(screen.width, screen.height), devicePixelRatio, +coarse].join(
    '|',
  );

/* ═════════ EQUIPO DE BAJOS RECURSOS ═════════
   Lo que solo se puede decidir al abrir la página: texturas de la cuarta parte, luz por vértice en el paisaje, sin eco y
   con un solo motor de rival sonando. Se decide con lo que pasó la vez anterior; la primera vez, por la gráfica.
   sv.baj: 1 le tocó un nivel bajo; 2 además se probó con todo y no aguantó, así que no se vuelve a probar;
   -1 así de ligero le sobró, y a la próxima se abre completo. */
const conocido = sv.autK === claveEquipo();
const bajo = (q) => q === 3 || q === 4;
/* el nivel con el que se va a abrir */
const INICIO = sv.cal ?? (conocido ? sv.aut2 : null) ?? estimar();
export const BAJO = sv.cal == null && conocido && sv.baj ? sv.baj > 0 : bajo(INICIO);
/* con efectos la escena se suaviza en su propio lienzo, y el de la página gastaría memoria sin verse. Sin efectos, solo
   en Fluida y en celulares, donde sale casi gratis: en una gráfica integrada es más de la mitad del trabajo */
export const SUAVE = coarse && !BAJO && INICIO === 2;
/* apunta cómo le fue al equipo con el nivel `q` */
export const anotar = (q, nuevo) => {
  if (nuevo) sv.baj = 0;
  sv.aut2 = q;
  sv.autK = claveEquipo();
  if (bajo(q)) sv.baj = sv.baj === 2 || (sv.baj === -1 && !BAJO) ? 2 : 1;
  else if (BAJO && q !== 2 && sv.baj !== 2) {
    sv.baj = -1;
    sv.aut2 = 2; // completo se empieza por Fluida; si sobra, sube
  }
  save();
};
