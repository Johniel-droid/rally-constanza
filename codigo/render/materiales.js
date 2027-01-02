import { comun } from './recursos.js';
import * as T from 'three';
import { PI, abs, coarse, cos, exp, floor, hsh, hypot, lerp, rng, sin, ss } from '../nucleo/mate.js';
import { BAJO } from './equipo.js';
import { anim } from './escena.js';
import { std } from './geometria.js';

export const CPS = { value: [...Array(8)].map(() => new T.Vector3(0, 0, -9999)) };
// por dónde van los carros: el público se aparta
export const wind = (m, amp, hop) => {
  m.onBeforeCompile = (s) => {
    s.uniforms.tm = anim;
    s.uniforms.cps = CPS;
    s.vertexShader =
      'uniform float tm;uniform vec3 cps[8];\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
#ifdef USE_INSTANCING
float ph=instanceMatrix[3].x*1.7+instanceMatrix[3].z*2.3;
${hop ? `float br=fract(ph*.371);transformed.y+=.13*max(0.,sin(tm*(5.5+br*2.)+ph))*step(br,.5);float ar=smoothstep(1.55,1.95,position.y);transformed.x+=sin(tm*(4.+br*3.)+ph)*.07*ar;transformed.z+=sin(tm*6.+position.x*5.+ph)*.09*smoothstep(.5,1.1,abs(position.x));for(int i=0;i<8;i++){vec2 dd=instanceMatrix[3].xz-cps[i].xz;float q=length(dd),kk=max(0.,4.6-q);if(kk>0.){vec3 of=vec3(dd.x/max(q,.1)*kk,sin(min(kk,1.6)*1.9)*.35,dd.y/max(q,.1)*kk);transformed+=(of*mat3(instanceMatrix))/dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz);}}` : `transformed.x+=sin(tm*1.8+ph)*${amp}*position.y;`}
#endif`,
      );
  };
  m.customProgramCacheKey = () => 'w' + amp + hop;
  return m;
};
/* nieve acumulada: blanquea lo que mira hacia arriba. `base` es lo que se pega a las hojas, que no tienen arriba ni abajo */
export const NIEVE = { value: 0 };
export const nevar = (m, base = 0) => {
  const antes = m.onBeforeCompile,
    clave = m.customProgramCacheKey;
  m.onBeforeCompile = function (s, r) {
    antes.call(m, s, r);
    s.uniforms.nvK = NIEVE;
    s.vertexShader =
      'varying float vNv;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
{vec3 nn=normal;
#ifdef USE_INSTANCING
nn=mat3(instanceMatrix)*nn;
#endif
vNv=normalize(mat3(modelMatrix)*nn).y;}`,
      );
    s.fragmentShader =
      'uniform float nvK;varying float vNv;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.87,.95),nvK*clamp(${base.toFixed(2)}+smoothstep(.3,.75,vNv),0.,.94));`,
      );
  };
  m.customProgramCacheKey = () => 'n' + base + clave.call(m);
  return m;
};
export const M = {
  world: nevar(std({})),
  tree: nevar(wind(std({ side: T.DoubleSide }), '.006', 0)),
  grass: wind(std({ side: T.DoubleSide }), '.12', 0),
  crowd: wind(std({}), '0.', 1),
  plain: nevar(std({ side: T.DoubleSide })),
  copa: nevar(new T.MeshLambertMaterial({ vertexColors: true }), 0.25),
};
/* ── texturas dibujadas aquí mismo: grava, asfalto, yerba y follaje ── */
const TZ = BAJO ? 256 : coarse ? 512 : 1024;
const rt = rng(9);
const ruidoT = (n, q, s) => {
  const a = (i, j) => hsh((((i % q) + q) % q) + s * 37, ((j % q) + q) % q);
  const o = new Float32Array(n * n),
    e = q / n;
  for (let y = 0; y < n; y++) {
    const v = y * e,
      j = floor(v),
      fv = v - j,
      b = fv * fv * (3 - 2 * fv);
    for (let x = 0; x < n; x++) {
      const u = x * e,
        i = floor(u),
        fu = u - i,
        c = fu * fu * (3 - 2 * fu);
      o[y * n + x] = lerp(lerp(a(i, j), a(i + 1, j), c), lerp(a(i, j + 1), a(i + 1, j + 1), c), b);
    }
  }
  return o;
};
const textura = (n, pix, mano, fuerza) => {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d', { willReadFrequently: true }),
    I = g.createImageData(n, n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const k = (y * n + x) * 4,
        v = pix(x / n, y / n, y * n + x);
      I.data[k] = v[0];
      I.data[k + 1] = v[1];
      I.data[k + 2] = v[2];
      I.data[k + 3] = 255;
    }
  g.putImageData(I, 0, 0);
  mano && mano(g, n);
  const mk = (cv) => {
      const t = new T.CanvasTexture(cv);
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.anisotropy = BAJO ? 2 : 8;
      return t;
    },
    t = mk(c);
  t.encoding = T.sRGBEncoding;
  // relieve a partir del claro y oscuro
  const D = g.getImageData(0, 0, n, n).data,
    d = document.createElement('canvas');
  d.width = d.height = n;
  const h = d.getContext('2d'),
    J = h.createImageData(n, n),
    L = (x, y) => D[(((y + n) % n) * n + ((x + n) % n)) * 4 + 1];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const a = (L(x - 1, y) - L(x + 1, y)) * fuerza,
        b = (L(x, y + 1) - L(x, y - 1)) * fuerza,
        q = 1 / hypot(a, b, 1),
        k = (y * n + x) * 4;
      J.data[k] = 127.5 + 127.5 * a * q;
      J.data[k + 1] = 127.5 + 127.5 * b * q;
      J.data[k + 2] = 127.5 + 127.5 * q;
      J.data[k + 3] = 255;
    }
  h.putImageData(J, 0, 0);
  return { map: t, normalMap: mk(d) };
};
const vuelta = (n, x, y, r, f) => {
  for (const a of [-n, 0, n])
    for (const b of [-n, 0, n]) if (x + a > -r && x + a < n + r && y + b > -r && y + b < n + r) f(x + a, y + b);
};
const piedra = (g, n, x, y, r, c) =>
  vuelta(n, x, y, r * 2, (a, b) => {
    const t = rt() * 3;
    g.fillStyle = 'rgba(38,26,20,.5)';
    g.beginPath();
    g.ellipse(a + r * 0.35, b + r * 0.45, r, r * 0.75, t, 0, 7);
    g.fill();
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(a, b, r, r * 0.72, t, 0, 7);
    g.fill();
  });
/* grava: 10 m de ancho; las ruedas pulen dos franjas y la piedra suelta queda al centro y a los lados */
export const gravaT = (() => {
  const n = TZ,
    A = ruidoT(n, 8, 1),
    B = ruidoT(n, 32, 2),
    C = ruidoT(n, 128, 3),
    E2 = ruidoT(n, n >> 1, 4),
    R0 = (x, y) => {
      const d = abs(x - 0.5) * 10,
        w = (A[floor(y * n) * n] - 0.5) * 0.22;
      return exp(-(((d - 0.85 - w) / 0.3) ** 2));
    };
  return textura(
    n,
    (x, y, k) => {
      const r = R0(x, y),
        v =
          205 +
          (A[k] - 0.5) * 42 +
          (B[k] - 0.5) * 36 +
          (C[k] - 0.5) * 34 * (1 - r * 0.6) +
          (E2[k] - 0.5) * 46 * (1 - r * 0.55) -
          r * 20;
      return [v + 4, v, v - 5];
    },
    (g, n) => {
      const e = n / 1024;
      for (let i = 0; i < 150; i++) {
        const s = rt() < 0.5 ? -1 : 1,
          x = (0.5 + s * (0.085 + (rt() - 0.5) * 0.05)) * n,
          y = rt() * n,
          l = (30 + rt() * 160) * e;
        vuelta(n, x, y, l, (a, b) => {
          g.strokeStyle = rt() < 0.6 ? 'rgba(80,60,48,.13)' : 'rgba(255,248,236,.13)';
          g.lineWidth = (1 + rt() * 5) * e;
          g.beginPath();
          g.moveTo(a, b - l / 2);
          g.quadraticCurveTo(a + (rt() - 0.5) * 8 * e, b, a + (rt() - 0.5) * 8 * e, b + l / 2);
          g.stroke();
        });
      }
      for (let i = 0; i < 9; i++) {
        const x = (0.2 + rt() * 0.6) * n,
          y = rt() * n,
          r = (10 + rt() * 26) * e;
        vuelta(n, x, y, r * 2, (a, b) => {
          const G = g.createRadialGradient(a, b, r * 0.2, a, b, r);
          G.addColorStop(0, 'rgba(70,50,40,.3)');
          G.addColorStop(0.75, 'rgba(70,50,40,.2)');
          G.addColorStop(1, 'rgba(70,50,40,0)');
          g.fillStyle = G;
          g.fillRect(a - r, b - r, r * 2, r * 2);
        });
      }
      const cs = ['#f3ede2', '#d9d0c4', '#c2b8ad', '#a99f96', '#e6d8c6'];
      for (let i = 0; i < 6500; i++) {
        const x = rt(),
          y = rt(),
          d = abs(x - 0.5) * 10,
          p = 1 - 0.93 * exp(-(((d - 0.85) / 0.34) ** 2)),
          q = d < 0.5 ? 0.9 : d > 2.4 ? 1 : 0.45;
        if (rt() > p * q) continue;
        piedra(g, n, x * n, y * n, (1 + rt() ** 4 * 6.5) * e, cs[floor(rt() * 5)]);
      }
    },
    0.02,
  );
})();
/* asfalto: agregado fino, huella pulida, grietas selladas, parches y marcas de goma */
export const asfT = (() => {
  const n = TZ,
    A = ruidoT(n, 6, 5),
    B = ruidoT(n, 40, 6),
    E2 = ruidoT(n, n >> 1, 7);
  return textura(
    n,
    (x, y, k) => {
      const d = abs(x - 0.5) * 10,
        r = exp(-(((d - 1.7) / 0.45) ** 2)),
        b = ss(3, 4, d),
        v =
          186 +
          (A[k] - 0.5) * 34 +
          (B[k] - 0.5) * 18 +
          (hsh(k & 1023, k >> 10) - 0.5) * 58 +
          (E2[k] - 0.5) * 26 -
          r * 14 +
          b * 16;
      return [v, v, v - b * 8];
    },
    (g, n) => {
      const e = n / 1024;
      for (let i = 0; i < 4; i++) {
        const x = (0.18 + rt() * 0.5) * n,
          y = rt() * n,
          w = (90 + rt() * 170) * e,
          h = (120 + rt() * 260) * e;
        vuelta(n, x, y, h * 2, (a, b) => {
          g.fillStyle = 'rgba(38,38,42,.3)';
          g.fillRect(a, b, w, h);
          g.strokeStyle = 'rgba(18,18,20,.5)';
          g.lineWidth = 5 * e;
          g.strokeRect(a, b, w, h);
        });
      }
      for (let i = 0; i < 16; i++) {
        let x = (0.15 + rt() * 0.7) * n,
          y = rt() * n,
          t = rt() < 0.6 ? PI / 2 : rt() * 6;
        const P = [[x, y]];
        for (let k = 0; k < 14 + rt() * 24; k++) {
          t += (rt() - 0.5) * 1.1;
          x += cos(t) * 13 * e;
          y += sin(t) * 13 * e;
          P.push([x, y]);
        }
        for (const o of [-n, 0, n]) {
          g.strokeStyle = 'rgba(16,16,18,.62)';
          g.lineWidth = (1.4 + rt() * 2.8) * e;
          g.beginPath();
          P.forEach((q, k) => (k ? g.lineTo(q[0], q[1] + o) : g.moveTo(q[0], q[1] + o)));
          g.stroke();
        }
      }
      for (let i = 0; i < 9; i++) {
        const x = (0.3 + rt() * 0.36) * n,
          y = rt() * n,
          l = (180 + rt() * 420) * e,
          q = (rt() - 0.5) * 110 * e;
        for (const w of [0, 150 * e])
          vuelta(n, x + w, y, l, (a, b) => {
            const G = g.createLinearGradient(0, b - l / 2, 0, b + l / 2);
            G.addColorStop(0, 'rgba(12,12,14,0)');
            G.addColorStop(0.4, 'rgba(12,12,14,.3)');
            G.addColorStop(1, 'rgba(12,12,14,0)');
            g.strokeStyle = G;
            g.lineWidth = 20 * e;
            g.beginPath();
            g.moveTo(a, b - l / 2);
            g.quadraticCurveTo(a, b, a + q, b + l / 2);
            g.stroke();
          });
      }
      for (let i = 0; i < 900; i++) {
        const x = rt(),
          d = abs(x - 0.5) * 10;
        if (d < 3.1 && rt() < 0.93) continue;
        piedra(g, n, x * n, rt() * n, (1 + rt() ** 3 * 3) * e, '#cfc6b8');
      }
    },
    0.013,
  );
})();
/* tierra fina: compacta y peinada por el paso de las ruedas, con ondas suaves; sirve para tierra, arena, barro y escarcha */
export const finoT = (() => {
  const n = 512,
    A = ruidoT(n, 6, 11),
    B = ruidoT(n, 36, 12),
    C = ruidoT(n, 150, 13);
  return textura(
    n,
    (x, y, k) => {
      const w = sin((y * 26 + (A[k] - 0.5) * 3.2) * 2 * PI) * 0.5 + 0.5,
        v = 206 + (A[k] - 0.5) * 34 + (B[k] - 0.5) * 34 + (C[k] - 0.5) * 30 + (w - 0.5) * 15;
      return [v + 2, v, v - 3];
    },
    (g, n) => {
      for (let i = 0; i < 90; i++) {
        const x = rt() * n,
          y = rt() * n,
          l = 20 + rt() * 90;
        vuelta(n, x, y, l, (a, b) => {
          g.strokeStyle = rt() < 0.6 ? 'rgba(70,50,38,.1)' : 'rgba(255,248,236,.12)';
          g.lineWidth = 1 + rt() * 4;
          g.beginPath();
          g.moveTo(a, b - l / 2);
          g.quadraticCurveTo(a + (rt() - 0.5) * 8, b, a + (rt() - 0.5) * 8, b + l / 2);
          g.stroke();
        });
      }
      for (let i = 0; i < 260; i++) piedra(g, n, rt() * n, rt() * n, 0.6 + rt() ** 3 * 1.9, '#d9cfc2');
    },
    0.02,
  );
})();
const sueloT = (() => {
  const n = 512,
    A = ruidoT(n, 8, 8),
    B = ruidoT(n, 48, 9),
    C = ruidoT(n, 200, 10);
  return textura(
    n,
    (x, y, k) => {
      const v = 212 + (A[k] - 0.5) * 50 + (B[k] - 0.5) * 50 + (C[k] - 0.5) * 70;
      return [v, v, v - 8];
    },
    (g, n) => {
      for (let i = 0; i < 4200; i++) {
        const x = rt() * n,
          y = rt() * n,
          l = 5 + rt() * 13,
          t = rt() * 6.3;
        vuelta(n, x, y, l, (a, b) => {
          g.strokeStyle = rt() < 0.5 ? 'rgba(45,58,28,.3)' : 'rgba(255,255,215,.28)';
          g.lineWidth = 0.8 + rt() * 1.2;
          g.beginPath();
          g.moveTo(a, b);
          g.lineTo(a + cos(t) * l, b + sin(t) * l);
          g.stroke();
        });
      }
    },
    0.012,
  );
})();
export const roadM = BAJO
  ? new T.MeshLambertMaterial({ map: gravaT.map, vertexColors: true })
  : std({ ...gravaT, side: T.FrontSide, roughness: 0.93, flatShading: false });
/* el camino lleva en cada vértice qué piso tiene (mz: tierra fina, grava, asfalto, humedad) y la mezcla sale irregular,
   como donde el asfalto se acaba de verdad */
export const cieloC = { value: new T.Color() };
export const landM = new T.MeshLambertMaterial({ map: sueloT.map, vertexColors: true });
/* sombras de nube que cruzan el campo: un dibujo suave que se repite cada 420 m y se mueve con el viento */
export const nubes = { f: { value: 0 }, m: { value: null } };
/* bajo la nieve no se ve el dibujo de la yerba, solo un poco de relieve */
const campoNevado = (s) => {
  s.uniforms.nvK = NIEVE;
  s.fragmentShader =
    'uniform float nvK;\n' +
    s.fragmentShader.replace(
      '#include <map_fragment>',
      'vec4 texelColor=mapTexelToLinear(texture2D(map,vUv));texelColor.rgb=mix(texelColor.rgb,texelColor.rgb*.35+.72,nvK);diffuseColor*=texelColor;',
    );
};
const conNubes = (s) => {
  s.uniforms.nF2 = nubes.f;
  s.uniforms.nM = nubes.m;
  s.uniforms.tm = anim;
  s.vertexShader =
    'varying vec2 vNu;uniform float tm;\n' +
    s.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\nvNu=position.xz/420.+vec2(tm*.011,tm*.004);',
    );
  s.fragmentShader =
    'varying vec2 vNu;uniform float nF2;uniform sampler2D nM;\n' +
    s.fragmentShader.replace(
      '#include <color_fragment>',
      '#include <color_fragment>\ndiffuseColor.rgb*=1.-nF2*smoothstep(.46,.6,texture2D(nM,vNu).r);',
    );
};
if (!BAJO) {
  const n = 128,
    o = ruidoT(n, 4, 3),
    q = ruidoT(n, 9, 5),
    d = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++)
    d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = d[i * 4 + 3] = (o[i] * 0.72 + q[i] * 0.28) * 255;
  const t = new T.DataTexture(d, n, n);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.minFilter = t.magFilter = T.LinearFilter;
  t.needsUpdate = true;
  nubes.m.value = t;
  landM.onBeforeCompile = (s) => {
    conNubes(s);
    campoNevado(s);
  };
  landM.customProgramCacheKey = () => 'campo';
}
if (BAJO) {
  landM.onBeforeCompile = campoNevado;
  landM.customProgramCacheKey = () => 'campoL';
}
const MEZCLA = `vec4 tG=texture2D(map,vUv),tA=texture2D(mA,vUv),tF=texture2D(mF,vUv*2.);
pz=max(vMz.xyz,0.)*(vec3(tF.g,tG.g,tA.g)*.9+.1);pz*=pz;pz*=pz;pz/=max(dot(pz,vec3(1.)),1e-5);
vec4 texelColor=mapTexelToLinear(tF*pz.x+tG*pz.y+tA*pz.z);
float ch=texture2D(mF,vUv*.23+.37).g;moj=clamp(vMz.w,0.,1.);moj*=mix(smoothstep(.85,.75,ch),1.,moj*moj*.85);
texelColor.rgb*=1.-.3*moj;texelColor.rgb=mix(texelColor.rgb,texelColor.rgb*.5+.56,nvK);diffuseColor*=texelColor;`;
const caminoFino = (m) => {
  m.normalScale.set(0.9, 0.9);
  m.onBeforeCompile = (s) => {
    conNubes(s);
    Object.assign(s.uniforms, {
      mA: { value: asfT.map },
      nA: { value: asfT.normalMap },
      mF: { value: finoT.map },
      nF: { value: finoT.normalMap },
      cielo: cieloC,
      nvK: NIEVE,
    });
    s.vertexShader =
      'attribute vec4 mz;varying vec4 vMz;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMz=mz;');
    s.fragmentShader =
      'varying vec4 vMz;uniform float nvK;uniform sampler2D mA,nA,mF,nF;uniform vec3 cielo;vec3 pz;float moj;\n' +
      s.fragmentShader
        .replace(
          '#include <normal_fragment_begin>',
          'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;',
        )
        .replace('#include <map_fragment>', MEZCLA)
        .replace(
          '#include <normal_fragment_maps>',
          `#ifdef USE_NORMALMAP
vec3 mapN=(texture2D(normalMap,vUv).xyz*pz.y+texture2D(nA,vUv).xyz*pz.z+texture2D(nF,vUv*2.).xyz*pz.x)*2.-1.;
mapN.xy*=normalScale*(1.-.75*moj);normal=perturbNormal2Arb(-vViewPosition,normal,mapN,faceDirection);
#endif`,
        )
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.93-.1*pz.z,.16,moj);')
        .replace(
          'gl_FragColor = vec4( outgoingLight, diffuseColor.a );',
          'float fz=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);outgoingLight=mix(outgoingLight,cielo,clamp(moj*(.1+fz*.85),0.,.75));\ngl_FragColor = vec4( outgoingLight, diffuseColor.a );',
        );
  };
  m.customProgramCacheKey = () => 'suelo';
};
/* el mismo camino con la luz por vértice y sin relieve: el piso llena media pantalla y es lo que más pinta la gráfica */
const caminoLiso = (m) => {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { mA: { value: asfT.map }, mF: { value: finoT.map }, cielo: cieloC, nvK: NIEVE });
    s.vertexShader =
      'attribute vec4 mz;varying vec4 vMz;varying float vFz;\n' +
      s.vertexShader
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMz=mz;')
        .replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nvFz=pow(1.-clamp(dot(normalize(transformedNormal),normalize(-mvPosition.xyz)),0.,1.),3.);',
        );
    s.fragmentShader =
      'varying vec4 vMz;varying float vFz;uniform float nvK;uniform sampler2D mA,mF;uniform vec3 cielo;vec3 pz;float moj;\n' +
      s.fragmentShader
        .replace('#include <map_fragment>', MEZCLA)
        .replace(
          'gl_FragColor = vec4( outgoingLight, diffuseColor.a );',
          'outgoingLight=mix(outgoingLight,cielo,clamp(moj*(.1+vFz*.85),0.,.75));\ngl_FragColor = vec4( outgoingLight, diffuseColor.a );',
        );
  };
  m.customProgramCacheKey = () => 'liso';
};
(BAJO ? caminoLiso : caminoFino)(roadM);
comun([M, roadM, landM, gravaT, asfT, finoT]);
