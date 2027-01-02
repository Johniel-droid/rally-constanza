/* ═════════ REGLAS DE LA SALA ═════════
   Lo que puede fijar quien crea una carrera con un amigo. Cada regla: clave, nombre y opciones [valor, texto, qué hace].
   La primera opción es la de fábrica. */
export const GRUPOS = [
  [
    'Modo',
    [
      [
        'hab',
        'Habilidades',
        [
          ['no', 'Sin habilidades', 'Una carrera de rally, solo manejar.'],
          ['si', 'Modo Carnaval', 'Piñatas con turbo, cocos explosivos, escudos y más. Los carros no se dañan.'],
        ],
      ],
      [
        'sal',
        'Arranque',
        [
          ['juego', 'Con minijuego', 'Quien mejor sostenga la aguja arranca un poco antes.'],
          ['pareja', 'Parejo', 'Todos arrancan en el mismo instante.'],
        ],
      ],
    ],
  ],
  [
    'Conducción',
    [
      [
        'caja',
        'Caja de cambios',
        [
          ['libre', 'Libre', 'Cada quien usa la caja que tenga en sus Ajustes.'],
          ['auto', 'Automática', 'Los dos carros cambian solos.'],
          ['semi', 'Secuencial', 'Los dos cambian a mano, con embrague automático.'],
          ['manual', 'Manual', 'Los dos cambian a mano y pisan el embrague.'],
        ],
      ],
      [
        'guia',
        'Ayuda de dirección',
        [
          ['libre', 'Libre', 'Cada quien usa la ayuda que tenga en sus Ajustes.'],
          ['si', 'Con ayuda', 'El volante acompaña las curvas en todos los carros.'],
          ['no', 'Sin ayuda', 'Nadie recibe ayuda para girar.'],
        ],
      ],
      [
        'carro',
        'Carros',
        [
          ['propio', 'Cada uno el suyo', 'Cada modelo corre con su potencia y su agarre.'],
          ['igual', 'Igualados', 'Escogen modelo y colores, pero todos corren igual.'],
        ],
      ],
      [
        'cam',
        'Cámara',
        [
          ['libre', 'Libre', 'Cada quien elige su cámara.'],
          ['cabina', 'Solo cabina', 'Los dos corren desde adentro del carro.'],
        ],
      ],
    ],
  ],
  [
    'Carrera',
    [
      [
        'dano',
        'Daños',
        [
          ['suave', 'Suaves', 'Los golpes afectan el carro, pero nadie queda fuera.'],
          ['real', 'Reales', 'Un choque fuerte o un vuelco te deja fuera.'],
          ['no', 'Sin daños', 'Los golpes no le hacen nada al carro.'],
        ],
      ],
      [
        'choque',
        'Choques entre ustedes',
        [
          ['si', 'Sí', 'Los carros se pueden tocar y empujar.'],
          ['no', 'Se atraviesan', 'Los carros pasan uno a través del otro.'],
        ],
      ],
      [
        'clima',
        'Clima',
        [
          ['tramo', 'Normal', 'El de siempre en cada tramo.'],
          ['lluvia', 'Lluvia', 'Llueve y el camino está mojado: agarra menos.'],
          ['noche', 'Noche', 'De noche, con los faros encendidos.'],
          ['tormenta', 'Noche y lluvia', 'De noche, lloviendo y con el camino mojado.'],
        ],
      ],
      [
        'vuelta',
        'Al volver a la pista',
        [
          ['0', 'Sales ya', 'Quien se sale vuelve y arranca enseguida.'],
          ['3', 'Esperas 3 s', 'Quien se sale vuelve y espera 3 segundos parado.'],
          ['6', 'Esperas 6 s', 'Quien se sale vuelve y espera 6 segundos parado.'],
        ],
      ],
    ],
  ],
  [
    'Reparar',
    [
      [
        'repa',
        'Reparar en carrera',
        [
          ['parado', 'Parado', 'Tocas Reparar, el carro frena y en 6 segundos queda como nuevo.'],
          ['marcha', 'Rodando', 'Se arregla en 12 segundos sin parar, con menos motor mientras tanto.'],
          ['ya', 'Al instante', 'Se arregla de una vez. En Contrarreloj y Rally completo suma 10 segundos.'],
          ['no', 'No se puede', 'Con lo que se rompa, así se llega.'],
        ],
      ],
      [
        'repn',
        'Cuántas veces por carrera',
        [
          ['3', 'Tres', 'Tres reparaciones por carrera.'],
          ['1', 'Una sola', 'Una sola reparación: escoge bien cuándo.'],
          ['0', 'Sin límite', 'Todas las que hagan falta.'],
        ],
      ],
      [
        'repf',
        'Si quedas fuera',
        [
          ['si', 'Reparas y sigues', 'Un choque fuerte gasta una reparación y 8 segundos, pero sigues corriendo.'],
          ['no', 'Se acabó', 'Un choque fuerte te deja fuera, aunque te queden reparaciones.'],
        ],
      ],
    ],
  ],
  [
    'Partida',
    [
      [
        'serie',
        'Serie',
        [
          ['0', 'Sin límite', 'El marcador sigue mientras quieran.'],
          ['2', '2 ganadas', 'El primero que gane 2 carreras se lleva la serie.'],
          ['3', '3 ganadas', 'El primero que gane 3 carreras se lleva la serie.'],
          ['5', '5 ganadas', 'El primero que gane 5 carreras se lleva la serie.'],
          ['p3', 'Puntos en 3', 'Cada llegada da 10, 7, 5 o 3 puntos. Gana quien sume más en 3 carreras.'],
          ['p5', 'Puntos en 5', 'Cada llegada da 10, 7, 5 o 3 puntos. Gana quien sume más en 5 carreras.'],
        ],
      ],
      [
        'sig',
        'Próxima pista',
        [
          ['misma', 'La misma', 'La revancha es en la misma pista.'],
          ['orden', 'La que sigue', 'Después de cada carrera pasan al tramo siguiente.'],
          ['azar', 'Al azar', 'Después de cada carrera sale un tramo al azar.'],
        ],
      ],
      [
        'vent',
        'Quién sale antes',
        [
          ['0', 'Nadie', 'Salida pareja.'],
          ['c3', 'Yo, 3 s', 'Tú sales 3 segundos antes que los demás.'],
          ['c6', 'Yo, 6 s', 'Tú sales 6 segundos antes que los demás.'],
          ['v3', 'Los demás, 3 s', 'Los demás salen 3 segundos antes que tú.'],
          ['v6', 'Los demás, 6 s', 'Los demás salen 6 segundos antes que tú.'],
        ],
      ],
    ],
  ],
];
export const NORMAS = GRUPOS.flatMap((g) => g[1]);
/* de cualquier cosa a unas reglas completas y válidas */
export const limpiaNormas = (x) => {
  const o = {};
  for (const [k, , l] of NORMAS) o[k] = x && l.some((q) => q[0] === x[k]) ? x[k] : l[0][0];
  return o;
};
/* juegos de reglas de un toque. No cambian el clima ni la partida */
export const ESTILOS = [
  [
    'Relajada',
    {
      caja: 'libre',
      guia: 'libre',
      carro: 'propio',
      cam: 'libre',
      dano: 'no',
      choque: 'si',
      vuelta: '0',
      repa: 'ya',
      repn: '0',
      repf: 'si',
    },
  ],
  [
    'Pareja',
    {
      caja: 'auto',
      guia: 'si',
      carro: 'igual',
      cam: 'libre',
      dano: 'suave',
      choque: 'si',
      vuelta: '3',
      repa: 'parado',
      repn: '1',
      repf: 'si',
    },
  ],
  [
    'Rally real',
    {
      caja: 'semi',
      guia: 'no',
      carro: 'propio',
      cam: 'cabina',
      dano: 'real',
      choque: 'si',
      vuelta: '6',
      repa: 'no',
      repn: '1',
      repf: 'no',
    },
  ],
];
/* las reglas en pocas palabras: [clave, texto]. `n`: cómo llamar a quien manda en la sala y a los demás */
const CORTO = {
  caja: { auto: 'Caja automática', semi: 'Caja secuencial', manual: 'Caja manual' },
  guia: { si: 'Con ayuda de dirección', no: 'Sin ayuda de dirección' },
  carro: { igual: 'Carros igualados' },
  cam: { cabina: 'Solo cámara de cabina' },
  choque: { no: 'Los carros se atraviesan' },
  clima: { lluvia: 'Con lluvia', noche: 'De noche', tormenta: 'De noche y con lluvia' },
  hab: { si: 'Modo Carnaval: con habilidades' },
  sal: { pareja: 'Arranque parejo' },
  sig: { orden: 'Cada carrera, el tramo siguiente', azar: 'Cada carrera, un tramo al azar' },
};
export const resumen = (r, n) => [
  ['dano', { suave: 'Daños suaves', real: 'Daños reales', no: 'Sin daños' }[r.dano]],
  ['caja', CORTO.caja[r.caja] || 'Caja libre'],
  ...['hab', 'guia', 'carro', 'cam', 'choque', 'sal', 'clima']
    .filter((k) => CORTO[k][r[k]])
    .map((k) => [k, CORTO[k][r[k]]]),
  ...(r.vuelta !== '0' ? [['vuelta', 'Salirse cuesta ' + r.vuelta + ' s']] : []),
  // sin daños no hay nada que reparar
  ...(r.dano === 'no'
    ? []
    : [
        [
          'repa repn repf',
          r.repa === 'no'
            ? 'Sin reparar'
            : 'Reparar ' +
              { parado: 'parado', marcha: 'rodando', ya: 'al instante' }[r.repa] +
              (r.repn === '0' ? '' : r.repn === '1' ? ', 1 vez' : ', ' + r.repn + ' veces') +
              (r.dano === 'real' && r.repf === 'no' ? ', no si quedas fuera' : ''),
        ],
      ]),
  ...(r.serie !== '0'
    ? [
        [
          'serie',
          r.serie[0] === 'p'
            ? 'Serie de ' + r.serie.slice(1) + ' carreras por puntos'
            : 'Serie a ' + r.serie + ' ganadas',
        ],
      ]
    : []),
  ...(CORTO.sig[r.sig] ? [['sig', CORTO.sig[r.sig]]] : []),
  ...(r.vent !== '0' ? [['vent', `${n[r.vent[0] === 'c' ? 0 : 1]} ${r.vent[1]} s antes`]] : []),
];
