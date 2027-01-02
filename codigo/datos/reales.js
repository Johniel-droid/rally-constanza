import { abs, clamp, floor, lerp, ss } from '../nucleo/mate.js';

/* TRAZADOS REALES. Curvatura cada 8 m y desnivel cada 32 m, sacados de OpenStreetMap (© colaboradores de OpenStreetMap, ODbL)
   y del relieve: SRTM en los ocho primeros, Copernicus GLO-90 en los demás. El largo sale de los datos. Cada letra es un valor: 64 niveles con signo, más finos cerca de cero. */
const REAL = [
  [
    'mVZgkkheaXZeaYagfktuqwzrTJLKHGIDHQXo16420ysqojmtslkppnvwonpujHJOQVnpiRNSONVp2449ujonovsVKLWfhox01splgknqupXGAEOTltqpvoTUbabktvvwoXSVgejpqmbVTYUSWluulimpmbWVajjjis380rinWHVvutjZcaSJAADYgecYWcnxvjQQSSYdmqmpxtiZZcjihklnthDAAOXVSWmqwtonXLOou44wztocOMQJIOajluwnaWXdejqrnruojljhZQMWXUWdgkvzrhkqrlgjljhdXQKIRluws10pnnilstw0oROQYdddffjrtocSLRcmmfffeeedZYcrxsoyy34zuYWZWPACISXYdksuqw1uqqZQQntzukdgcZYbhegkpokp',
    'AAAAAAAApnHAAAAAAAAAAAAAAFRMKMXssUKGBAAADOHCDFIMPNOly20wulNd89rOVlrz40hKFGIGIOhqtx3330y1++7mVvxlTXlX',
    41457,
  ],
  [
    'eeefhlmiegedZXbeeffflttlhmrokquqx0vyusvpqsnhaTTXWYbhdYVXgedbhqurrputkheZTTUTYdgegegebUTQNPLOVaowvtsourldZVTNMSkpuwrrolopcVWYQQUQRTSTPPVTUhov35zuuoggjmjVOSNKONPONPXVQUXbowxvqolWSMKOSUQVnuwyywuwvwyyxqoVMNHKPYcZUWbckrtvxwxzxwuplliegegehmpniggeggijjpttvqmnqqqrldbWUUTUNMVWYcknorqlhkhgcXXWUWTPNPVRTPNVgfffebYZnmmqqswqsqkkkdXWTPNORQQPScqtxvmZSPLKQattmoplkljfhnuvywzzxpjcdgdaZaXQVptu00vtvvqjegegegegegdZTWUS',
    '111yyzwtx7++420x14421zvz7+8334562to5++++4k6+9OOz+93wuy4553566434455664101341resz027+7zy0yz6+9+++++3x',
    70792,
  ],
  [
    'YkmnjheegegegdaXZebUSXYVWedZWZnvy34zuohgfffffdaZdbTNRTZdeeghlmkpv0wtolcUSVVWQLKKQSNGKUcoqroXNGNapppmlljdgfgjouzwtrqkdZZcdgghlmihefffffffffffffffffdZXWRQQRSWegjonkotyxvrZWUSWVXjpu2xorqwyzwqombXVbaWYbdXSVPMQPVeefeZUWTRXjlrusslksvuuphnqneegegilkhggfffeddeegikijmopsrqpsvwwwnXTKEGPgqsrpmidaadgltsonjhcZZbhdZTSPSbcgYPKIKVjhghlnljoqtuutlUSNEGOXZWcoou1yurplggdaXYTORROQVWZdegcZXadaZdeimjTRXhsz1xrolgffffffed',
    'WZVTVXdljeouvkSRXsvslWSVoutpmXUXlpkXWXZkokXUWjnnlcXXYblomaZcmlklllrsqjbWSRUjppniZaknlXTTTRRWkpqpsx1y',
    17756,
  ],
  [
    'fffffffeaXYZXZfhkolmnooookdgjmjhkqqnqopprvvwtqwuuyudQNNNRRVdfedmttsrpnnrmWUQPPORQTabjoqqqurmkigggffdZWafcdaXaooqqpupcZYYTUXSTWSVaddedZWTPSTUituw11zzwvsmZVOMLKMMNTadegijinrswz01yromeeffffffeZTSTSQPRUSSTioorvvsoYXXTOQQUXXUSVTPONSbcaZbWQRSRPluywvxvniheYVZoqsrrtwyvriZTRTWairutunpsljihgbVRQNMMJJLTZWXqxvyvnrskeffffffffffffgiljhcXRSTTVZcgeebWSQSURVVZmrvxz02zzxmYVWTURRSQQVSOSTYchlpvxwzwmhYUUSQTUbbYZcheeaV',
    '10zzxy340z1212695tnx4993wy23tpz7+9++4WKn7+81kSXqw23xt141vrx48845998zXQSs586530yxsv154681lltw0550yxzz',
    47062,
  ],
  [
    'emdggegegegegegcXUZcjt0tlu2vp0znhgffZSQXcXOPYeeiotpjeebPDLYVMNOAEZgaROWceefnz2qpwy4372mcheegebTPVeegeglrojhoxvnmwxnbUPRKLEAQcWKLVggq65rl09ult61lgnspkkoohoywmdXVadeaRLSceeZXZgegedVNQZcQFMXnxzolqpkhgegegelw1rjpvqimz5tko36reegegbQEMZeegegegbXXiuyriheltwoffffffffbRNTcgecQAEXffaQMUegejrxrkdgffcUPVdgegegZRPYggffYQQXdeefffffffffffffdYXZdggmy3tifffit3wkhlw2skdefVHGVhgegenyzqejrwriggffdVLOZfaOFPdegeYQRYgcU',
    '614+++++DO5+66++1IKs75tqx11487vUiwxvy5993zzzxrQKp40kWkYNMZqjOKJKHFKp57tIHQx330su6975QAAAAAzzwwwuty34',
    25572,
  ],
  [
    'jdbbegkqrkdZQMdwwwxxyoZbdbTHHPZpnmcLCJHPVQWddbcdktvnTILhv93sspjhlojhZRQXhgbVRXclrqjhkstmjrvrv2uquqhbXYaRNUWQUTRLJUddgegeeeZOJTw3urdMKURSbgkstotyqbSNKDOw8523yvqcYacYVZekpnZSUUMQXOLUkuwpcbbly4wuSFMWcionjbSPWgnojhmqojjlihebbXIDSdghhfffiptqu0rpuriekmlehmqmVTOLFJVcelpliffipuokt3whYVYflqoieghgkvzusvzyUILMPRMRxvcHFJV4+58vUSZlokVPPJNWWWbbZp20suoKIPYwzqaZbTPWaVQVdekpppwxonmiYQSYUOSahdTHMROXcdmwxniegmrphgfe',
    '+++wvwtpssbVdot0++++8ZUblXQPUswrSLJKOQRUnx35zvx12xfRZ1++5aPXw5+++4MKRUVctzynTRo3++0v27++91xywsRDAAAJ',
    16491,
  ],
  [
    'qWUZklieeeffffinnjeZWWTOKIKKKRiroruvrrlTPPQYmotvotqlbVQNHLShrv1xy0wsnikjejnnorvtrmcacYYdfffffffffffcYWXVSPSRTVTTZdfffeaWWQNNTUWahgiqwxzxuvxvw01yqmXTVYntrqkUSQNMRYmuxyukhgffaUSRLJKTYddceebYXcaTSUTSVgnvxzz2zsrohggebWWVPNNVZXTXdZVSTXksvyzxvwxywywvrpnihegegegeggiigaXSKEEKPOWmldimnVRWYXYdekortvxvtmTSRMJKJLMNUabdejmnjnpprprplmmsvxyy0zwwtqolaWSLGFLRVVcpnmprwwsZRXZXYbrwxxvtonZRTWSTVUQTUSURPSUbdedcbYTWbZYh',
    'Uy6+++5RSsxzywpo068766775448+9ydsvWJMXoRGEGKGDDEFBACJMKFDDENix23znIAAAAKYsUEAAAAAAk0nEAAAGLUZLAAAAAA',
    16043,
  ],
  [
    'ggegeeYSUbgegecaRGJOPauwzzwvkTPKLOSNRtxsyzwyriaVUOMNOSRXWOPlvw1wpsptwtsqijmmiegeeXPPSMJJSTYXPQahgegkqsmkookiorlhgegegegelw2tggltsUNTdYOPYdgjnmjXOQYXYbYjx0ypeVOOJMUYaddhpwvwwwvngegegcXWYURTSQOONKKWdefffffecYZcheegegegaURYcheegecWVbdeginnbMDPUKKXkolhehr40mhbTRWZMGSluumn07xyyVQWbTQWccRFMYdeefglsssuonvwqs7+6kdgegeeYRRYdegYNKUcYWZdgeWNMXgpzxxzqiggffeZSRaedXSVdeefis2ykXMNWaSKQadinnjfmy2qiefgkqpkhegijhff',
    'QTMFAAOLAAAtpAAAFlOMMEAAAAAAAFNUTMGCCCDCDHHEBCGGHJJHFFEEFDCGSlQJMjqZUXu3778yLDHOJAABVYZtz1yz9+++HAAA',
    123,
  ],
  // 8 Zona Colonial
  [
    'fffffgijjjhdZRHGPYcffffgghiihgffcZTPRk5+xmifffffeaTGAMXcfffcXODGSZdedcbbcejox61rkhfffecXPFISZdeedccdeefffgggggfffffffffggggggdZRGFPXcffffgghhhghiihggffedcccdefeaTDAPYdfffffgghhggff',
    'opuxzuhSQPTXaTQPTZnkaXYbjmnkaXYYWUWfoqommtz0x',
    17376,
  ],
  // 9 Pinar Quemado
  [
    'ppuuoZUUURQRPPQOMOZv00xurnnqqnnpokhebVSTYYUSRMJJIOkrrtxxwtpligjlmkhgffinuyzwtssrmdXVWZcdZTPQOJLPSTRPOTkw770tppndVQHGLMOWv240uqpkSJILRYdhkqtrnnpopw11yvrjUQNKLPUakoomossrvwnRNMKKNSXcmrtqpssoorwzzwmTPMLM',
    '5997530y++++bAAAAq++++++AAU+++++lAAJ9++5svy25zoRUX',
    19280,
  ],
  // 10 Las Mercedes
  [
    'YYbddaZZYUQNJKNSanoopruxvuwunklmlikoqpqutqniXWWUUSPQRRVabYWYcefffhjmnligfhkotxxzztnkhdbYXYZZYWUUUSRSSSWbilooonmcWRPRVVUXaYWXadfffecZZbjorqoppopolhfdaYYagmswxusnZVWXZbeffffffggggfffcZXWYYYZXWYbdaVSTWWWZchjmpqqqokhffffffecZWVVVUQOORUXhopoomjcZYZbdmrtssqmnomjgfecaZYWWVVVXahklnptvuqm',
    'twqUNX1++3mW1+++439+9401332120urw35721142yttttuvssuxtstxxxxxxxz02zvsqn',
    27824,
  ],
  // 11 Morquecho
  [
    'Ycefinrroostpjgfffffffjpy0tlgffcXRQVbeffffffjpvwqjgeZOBHUcfffffffffdYPKPXdfgkt77sjffffginssnjgffffffffffffgkprqlhffffffffffffffffffffffebWQPUaefffhlrtrlhffipx0ulgfffffeZPHLVcffcUIDPZefffffgks45skfffffffbTJHRZefffhny6yohfffffffdZUSUZdffffffffffffffglt1zqjffffdYRLPWceaWTVZdfffffgjpwyrkgffffffffjr45tkgffcXRQVaZRLNVbfecbabdffdaWWZcefcYTRVaeff',
    'fbTOMRdolflmlfffosvsjURSTUVWXjqtqomkYVUUUUUUbrvsoffjmnhXUWZffbYXVTRPNRt33vjdkoWNJLQVW',
    33563,
  ],
  // 12 El Rincón
  [
    'WJAMYdfgmw92qt22seTLMUbffhlrvtnifffeaTNPWbfebYXZceffffffffffhknomigeaQDHTinpnkbTLKTahmsurlkt+8rjhjnomigffffffffffffimqsojgks10rjdWIBNky4xbNIOYdfffffhmsvrlhebWSSXcfffffffdYOGLVcgkqvuokoutoiffffffcWRQVbegjptsmXSRVbefgkryynOKQZlonjhfffffffffffffffffhmtxtlVQPVbehlqtqldccefffebYWYbdbYXYbeghjjiklkjmpplYVXmsurkWRRWillkmomaTOPUdllnqsttseONWpturmgaXXYYYacbXVVWXadecbcdeffffffedbabdeeeilopniZVVZhmomdXVWYXXZZVRSYlonpttpoqojgfdbYXZiottkUSTRQUaikkiknqokikopnmppmibZZbYSPTXWWZccZXXVTUl1+7rhYXWRNOPRWXWZosqmhcYUUYcbWTVWSPTZlqspkYSOKHNZqw13zvrtwywpTLHIM',
    'oorruuyy1133443300wwsspprrssnnVVRRSSWWbbooqqrrrrrrqqppnnllbbXXUUTTUUXXWWTTQQQQTTWWVVSSRRRRSSRROONNOOQQQQNNJJEEBBAAAADDGGJJMMOOTTbbnnoo',
    52945,
  ],
  // 13 San Rafael a Paraíso
  [
    'fVRQRRTUWakotx143zwxuqmmljhhloonppmhbZWTTVVUUUUWVUXYUPNOPPRTXcfhknqrtutrolihigXSRRQRUZdghjlprrstuurlcWSPNNSYdffhkprrqommkhfffhjmpponmmmkhcZWTSTVXadffffffedaXVUVZdiloqstuuspmmkhgfffgillaVSPPSWbefffffffffdbYYaddaZacgknqrtvxxupgYacZVUXaaYZbaZZZXYbdbaacdbVQONPPNLMOQTZijlqvxxxwvupkcZWTQQRTUWamswvuuvwyxtsrpmkcWTRQRQQTYdfffgimqrrssrqpnjbZVROPSVZmqtutpkhfffffffffffecZXXYYXWXZZZYXYYYWVYabcefdbYYabZZababbaabdfffffffedaZacefffffffffgilnnoppomligfffffffffgjmnmmnoolifffeaWUTTVZZYZbaYWVWXadfffffffffffffffffffgjmoooonmllmonmnnllkigffffffffffffffghiibYXYXWVWXYabbcghhjmoomjhffffffecaYYXYYYZceffecbbcefebZYaddaXUTUWZdfghkllhbbdefffffffffffgijjklllkjij',
    'nnjjaakkuu3399++++775522zzxxxxwwttqqoonnjjUUQQOOPPQQOOLLNNUUoottwwuuppZZVVUURRNNMMNNOONNNNkkwwvvkkRROOMMGGAAAABBHHOOmmyy3355554411wwssrrmmiiZZTTLLEEDDGGOOjjqqss',
    63721,
  ],
  // 14 El Platón a La Ciénaga
  [
    'hlrw13zvsokhikmlidYSNJGIPZt01xrmjhdccdefffgjnpnjghjnomjgfffffebZYZcdaYZbdecZWXadffffffffcYSQUaefffffgikkigfffffffffffebYWYbeffhknolhffffffecaYZcedbZaceffffffffffffgjnqqrw1440vsplhdZXXadfeaVSVYXVXbefffedbabdeffffffffffeaUPQWcffffffffffffffffffffffffdaXYYUTWaefffffffffffffffffffffffffffffgilmljhjorpnoollnmjhfdaVSQOOPONPVaefgiloolijlmjhgimqpliffffffffffebXUVZdffffffffgjnrqmmoolntyxtokgecZXYbdfffgjmomknqplhffffffffffffffffghjkjhgfffffgilnligfffffffeaWSOKJLPVbeinv385wnhfdZVSPIBENUVVXaWQQVbdZURTURSXchkptuusuz1wpjgfffffffffffffffffffffffffffffginrsuz0wsqqnjgffffhjmljhfffdaURTYdffffffffffffhkopnjgfgjoqdQNKFEKQUZdcYTSVaefhknmkimt057yZPLMQTWbdZVTVadbYWYbeffffeaURUmsqlhfdbZYadffffffffffffffffffeZUQRTTUVYchjmmkhilnmjgfffilookcXSSWbegimomjhkqw12vnjmqqmigfhmqsqpqokgffimstpmopniZVTURNNQTUSRQPOPQTXbdfinrs',
    'IIEECCBBBBBBAAAAAAAADDKKTTUUPPLLIIGGGGFFFFFFFFFFEECCAAAACCGGKKNNMMJJGGFFFFHHJJKKKKKKJJHHGGFFFFEECCAAAAAAAAAAAAAABBEEIIMMRRSSNNHHEEEEFFEEDDBBBBDDFFGGIIJJJJJJIIHHIILLNNQQTTWWVVQQNNKKFFBBAACCHHOOYYooppoo',
    79309,
  ],
  // 15 Calles de La Vega
  [
    'ffdVCDXffffffghhgfffffcdrphffffffffffffecbdfiiccffffeeeffffffffgkiZdffffaTpqgfffffhihfffffffgijhffffffu+3ifffffhihffb0+xgffffg0+yaZcMAKeffffffeMAKeffffffffdceffffffhihfffffffgggffffffebbefffffhigfffffffffffecdfffffffffffcglhffffffffq96lffffdZmmhffffffdcdffffffffbYbfhhgfgklhffffecceffffj5+uhffffffdXXcffffffeZWaeffffjbYjihkjgfdabefffffffffhhgffffffffffeKAGRbfffffhjibXZefffik',
    'nmjdaZZabhjllmljcZXWVVVVXYbjlmnnmljdbaachkmoopponlhaYWWWWXZbfjjjhcaYXWWXYailnoppponlibaZabgjl',
    57315,
  ],
  // 16 Subida de Isabel de Torres
  [
    'UZfffflsphfffffbTUcffffbXYefffflolffffffffffcYaefntogfffffcWWcffffffffeYUZffffffffjmjfffffffffdZbeffffffirskffffaOPaffffffnzxjfgmpkffffbOMYfZTXehsxofffeVOVeXSYcJBRikjgfffffffffffffffcWVcfffffffffffffeWRXfffffXNRcebadffdZZdffffgnsnp3yjcZbeYNPbfdbdffoythfffffYPTdfffffffflqngfffmvsigosnfffffffhigfffffbUWdfffffffffffffffffdZaefffffffffffffffffffgjkhffffffffffffffffWOTdfffffffffffffcbdfffffffffffffgggfffffffffffhihffhu20vrw3ttrhltqhfffhrtlffffffeccefffffhmlXaZTWYVZfffbRKHIJNT',
    'uwxyz0234556778888888888888888888887654310zxxxyz1358888888888888888888888887766667888888888888888888888888888888887531',
    67589,
  ],
  // 17 Moca a Jamao al Norte
  [
    'SUWTUTZUTv2zwusjaTVZWWQScZYdfffeZYcXRWYUYeeVQVTUWSQZhgffgklhhkkhfffffffgiignroqmirtkffffffhmniffffffmvshlqmgfhmmhffffffcWVbVQOQUVVclopsogfffffffcacfbQOUWVanolpuzusvsUVdYVYXZcachnnmqnijgmrnjqpnlorkfffffbZbZZZWWUPLPQMNYUWdccebXXWZdWUZVWXUZoojooimsnfaZdfffkqphffhmnijqpiihmrngkliosnmlgffffffffffjklokippiZYbfdVSXUVWSIJbjWSXksyywnokffffhoqkfffffcZaeffgy+rOMl0vWNNLLPILQcpPRhw2oWYemrnjrrkopjpqjjomiopjinnhffjomWLQllgffffWDEYgv80qaQPaffjmlgfhqtmffffbOMYffmrnilkkrqiZUevsbZoqrrXWcgmplffgqvorsDMerwollVVTXXQXifbUVdfffbJDUr7zqsjRQ75xm',
    'mmkgaXVUTSSRRRQQQQRRRRRQQQPPOONNMMMMMMMNNOOOOOONMLKJIHGGGGGHIJKMNOPQRRSTUVVWWWWXZgmqtvxyyyxuqjUQMKIHGGHHJKMPRVbnrvy02467888765320yw',
    72108,
  ],
  // 18 El Seibo a Miches
  [
    'yuqwpfeTNVffffffffp2wifYTWeffffZOPafffffffeWRWefffUKRdULRdVPVeffffkpmgfm0zlffffffiqrjffeVPVefffffffebadfffaPOVKOcfffgt4vgoytu2svwlffYPRcaRSdqrjRLUZJIWRSbmvtifiqskfffgkmjfffffgmplfffionhfffffbVXdffffgnsngffffffffffffgnrlffffbWYefbQPZWVaXYdfffgrxphmojffVMSefffffffmrmgffgv5tpxrgjqohfffhsxoeOCPefffmtpgfffffffdWUbfffcROYfffffffffffffffffffffffffffffffbWYdfmrw3tgfbPOWHFOMWu0qxzXHLLLYddegnsnglz286mnuqhdYYdbSTTJQdccgs0YKV12mSJSebPMXZXQHQeffYNQcfffbSSbffffffq0tgffZUWefffffffjrrWDGXWZkvvlpqjffffffffffffffffffffffffffdaaefffffffffffffnyviffffffffYQScfffaWYeffffiuzoffnzvifffjpohff',
    'ttuuuuutsrqonlhaYWVUTSSRRQQPPPPQRSTVWYZaaaZYWWVUUUVVWWXYYYYYYYYZZabdhjkklllkicaYXWVVVWXYbimoprstvvwxxyyxxwvutsrrrqqponlgaZYZbilnopponldYWUSRQPQ',
    76771,
  ],
  // 19 Los Cocos a Polo
  [
    'nojglmjfffffgmokffipqjfffglmjfffffffbXYebVWdfeYWafffffeccefffffffffffecddTOWfbVWdionhffjmkgffhopjfffffffffffffffffffffffffffilkgfffffkonlpohhorlffffffffgjkhfffffffeYVaffffaUWdfffhjifffffffffffffffbRRafffffffffffffffjpnkvvkfffghgffffffffffg0+zgffhihhqumx3quynfaSTceXUafcNJSTYRNbr0yoXEAAIZrppljjhtyor4y1zqtnnndROYfcWXddRNVSRakmjsvnonhq2wieccdffiqrjfffffffiopifffffffffffffinmhfYRTTMTZWaYRVefgptnqsmwxlfdccffffffcUTafcWXdfffffffffffffffffffXPUcSQZXPTdfeXTYfgijghlmipuogghhfffffgmplqvnhmnjz6qfcVUbfffWNSdfffaNLYeSMUfffeZXbffYSWegovpgffnupiqrkfffffdabefcXYdaLIXZOPXRUdmsogorleSJTvvl0+xz2nffdNGTo40kfdWTZffffWNSdffcTRZfffffbYaecPMVOQdz6rmwujfdaadffffffbUVc',
    'tvwxz0134455555544333322222222110000001111111111111100zywusqonmnoqstvwyz1234567788887541zwtrpnnoqrtuuvvuutrqonmmnpruwy1245678888776531zwtpjYVTSRQQPPONMKJIHHGGGGHI',
    84617,
  ],
];
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-';
const leer = (s, m) =>
  [...s].map((c) => {
    const v = (ABC.indexOf(c) - 31) / 31;
    return v * abs(v) * m;
  });
/* i negativo: el mismo camino en sentido contrario */
export const real = (i) => {
  const r = i < 0,
    q = REAL[r ? -i - 1 : i];
  let k = leer(q[0], 0.088),
    e = leer(q[1], 5.2);
  if (r) {
    k = k.reverse().map((v) => -v);
    e = e.reverse().map((v) => -v);
  }
  const L = k.length * 8,
    K0 = [],
    E = [],
    H2 = [0];
  for (const v of e) H2.push(H2[H2.length - 1] + v);
  const pi = (A, u) => {
    u = clamp(u, 0, A.length - 1.001);
    const j = floor(u);
    return lerp(A[j], A[j + 1], u - j);
  };
  for (let s = 0; s < L + 110; s++) {
    K0.push(s < L ? pi(k, s / 8 - 0.5) * ss(20, 60, s) * (1 - ss(L - 60, L - 20, s)) : 0);
    E.push(pi(H2, s / 32));
  }
  return { K0, E };
};
