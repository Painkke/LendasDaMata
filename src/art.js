// Lendas da Mata — artes PROVISÓRIAS em pixel art (desenhadas no código).
// Quando os PNGs do SpriteCook estiverem na pasta assets/, o jogo usa eles no lugar destes.
(function (root) {
  'use strict';
  const PAL = {
    '0': '#14101c', // contorno
    '1': '#b07548', '2': '#7f4f2e',                 // pele
    '3': '#efcd72', '4': '#b98f3f',                 // chapéu de palha
    '5': '#c9343f',                                 // bandana
    '6': '#7f8a52', '7': '#4f8aa3',                 // blusa, calça
    '8': '#6e4a2a', '9': '#cfd8df',                 // madeira, ferro
    'A': '#201c2b',                                 // cabelo
    'B': '#e8f6ff', 'C': '#93c9e6', 'D': '#38f0f0', // visagem
    'E': '#3d4358', 'F': '#66708f', 'G': '#efeedd', 'H': '#4af0b2', // porco
    'I': '#2c2236', 'J': '#9a99a8', 'K': '#ffd84a', 'L': '#a855f7', // matinta
    'M': '#ff7a1a', 'N': '#ffd84a', 'O': '#c8240f', 'd': '#fffbe6', // fogo
    'P': '#ff8fc0', 'Q': '#ffd0e6',                 // boto
    'X': '#4b2f63', 'Y': '#7d55a0',                 // morcego
    'Z': '#2f6b2f', 'a': '#6aa63a', 'b': '#e2dc72', // cobra
    'c': '#7cf6ff', 'e': '#ffffff',                 // alma (xp)
    'R': '#1d3b2a', 'S': '#27503a', 'T': '#3b3328', 'U': '#2f2920', 'g': '#335f44', // chão
    'V': '#1c4f73', 'W': '#2f6f99', 'w': '#7fc4e8', // água
  };

  const ART = {
    pescadora: [
      '......0000......',
      '.....033330.....',
      '...0033333300...',
      '..033444444330..',
      '....05555550....',
      '....0A111110....',
      '....0A110110....',
      '....0A111110....',
      '.....001100.....',
      '....06666660....',
      '...0166666610...',
      '...0166666610...',
      '....066666088...',
      '....077777088...',
      '....0777777000..',
      '....077007700...',
      '....077..0770...',
      '....011..0110...',
      '....000..000....',
    ],
    visagem: [
      '.....00000......',
      '...00BBBBB00....',
      '..0BBBBBBBBB0...',
      '..0BBDDBBDDB0...',
      '..0BBDDBBDDB0...',
      '..0BBBBBBBBB0...',
      '.0BBBB000BBBB0..',
      '0CBBBBBBBBBBBC0.',
      '0C0BBBBBBBBB0C0.',
      '...0BBBBBBBB0...',
      '...0BCBBBCBB0...',
      '....0BBBBBBC0...',
      '....0CBBBBC0....',
      '.....0CBBC0.....',
      '......0CC0......',
      '.......0C0......',
      '........00......',
    ],
    porco: [
      '......00000000......',
      '....00EEFEEFEE00....',
      '..00EEEEEEEEEEEE0...',
      '.0EEHEEEEEEEEEEEE0..',
      '0GEEEEEEEEEEEEEEE0..',
      '0GGGEEEEEEEEEEEEEE0.',
      '00G0EEEEEEEEEEEEE0..',
      '.0GGEEEEEEEEEEEE0...',
      '..00EEEEEEEEEEEE0...',
      '...0EE0.0EE00EE0....',
      '...0EE0.0EE0.0EE0...',
      '...000..000..000....',
    ],
    morcego: [
      '0..............0',
      'X0....0..0....0X',
      'XX0..0X00X0..0XX',
      'XXYX0XXXXXX0XYXX',
      'XYYXXXKXXKXXXYYX',
      '.XY0XXXXXXXX0YX.',
      '..0..0XXXX0..0..',
      '......0000......',
    ],
    cobra: [
      '............0000..',
      '...........0ZZZZ0.',
      '..000.....0ZaKaZZ0',
      '.0ZZZ0...0ZZZZZZ0.',
      '0ZaaaZ0.0ZZbb00...',
      '0ZbbbZZ0ZZbb0.....',
      '.0ZZZZZZZZb0......',
      '..00000000........',
    ],
    matinta: [
      '.......00000..........',
      '.....00JJJJJ00........',
      '....0JJJJJJJJJ0.......',
      '...0JJJ11111JJJ0..00..',
      '...0JJ1K111K1JJ0.0EE0.',
      '...0JJ1111111JJ00KEK0.',
      '...0J1112111110.0EEE0.',
      '....0011111100.0IIII0.',
      '...0IIIIIIIIIIIIIIIII0',
      '..0IIIIIIIIIIIIIIIIII0',
      '.0IIIIIIIIIIIIIIIIII0.',
      '.0III1IIIIIIIIIII1I0..',
      '0III11IIIIIIIIII11I0..',
      '0IIIIIIIIIIIIIIIIII08.',
      '0IIIIIIIIIIIIIIIIII08.',
      '.0IIIIIIIIIIIIIIIII08.',
      '.0IIIIIIIIIIIIIIII0.8.',
      '..0IIIIIIIIIIIIII0..8.',
      '..0IJIIIJIIIJIIII0..8.',
      '...0I0II0III0II00..8..',
      '...00.00.000.00....8..',
      '..LL0110..0110LL..LL..',
      '.LLLL00LLLL00LLLL.L...',
    ],
    boitata: [
      '....OOOO........',
      '..OOMMMMOO......',
      '.OMMNNNNMMOO....',
      'OMMNNddNNMMMOO..',
      'OMNNNdKdNNNMMMO.',
      'OMNNNNNNNNNNNMMO',
      'OMNNNNNNNNNNNNNO',
      'OMMNNNNNNNNNNMO.',
      '.OMMMNNNNNMMMO..',
      '..OOMMMMMMMOO...',
      '....OOOOOOO.....',
    ],
    seg: [
      '....OOOO....',
      '..OOMMMMOO..',
      '.OMMNNNNMMO.',
      '.OMNNddNNMO.',
      'OMNNdddNNMMO',
      'OMNNNddNNNMO',
      'OMMNNNNNNMMO',
      '.OMMNNNNMMO.',
      '..OOMMMMOO..',
      '....OOOO....',
    ],
    arpao: [
      '..........9...',
      '8888888888999.',
      '..........9...',
    ],
    boto: [
      '.....PP.......',
      '...PPPPPP...P.',
      '.PPQQQQPPPPPP.',
      'PPQ0QQQQQPPP..',
      '.PPQQQQQPP.P..',
      '...PPPPP......',
    ],
    luz: [
      '..NNN..',
      '.NdddN.',
      'NddeddN',
      'NdeeedN',
      'NddeddN',
      '.NdddN.',
      '..NNN..',
    ],
    alma: [
      '..c..',
      '.cce.',
      'ccccc',
      '.ccc.',
      '..c..',
    ],
    bau: [
      '.00000000.',
      '0884444880',
      '0844444480',
      '0000KK0000',
      '0888KK8880',
      '0888888880',
      '0000000000',
    ],
    tacaca: [
      '..NNNN....',
      '.N0000N...',
      '0MMNNMM0..',
      '0NMMMNN0..',
      '08MMMM80..',
      '.088880...',
      '..0000....',
    ],
    muiraquita: [
      '...0000...',
      '..0aaaa0..',
      '.0aKaaKa0.',
      '.0aaaaaa0.',
      '0aaZaaZaa0',
      '0aZaaaaZa0',
      '.0aaaaaa0.',
      '..0Z00Z0..',
      '...0..0...',
    ],
    fogo: [
      '...N....',
      '..NN..N.',
      '..NMN.N.',
      '.NMMNNN.',
      '.NMOMMN.',
      'NMOOOMMN',
      'NMOOOOMN',
      '.NMOOMN.',
    ],
    bola: [
      '.NNNN.',
      'NMddMN',
      'NdddMN',
      'NMddMN',
      'NMMMMN',
      '.NNNN.',
    ],
    nota: [
      '...LL',
      '...LL',
      '...L.',
      '...L.',
      'LLLL.',
      'LLL..',
    ],
    tufo: [
      '...g....g...',
      '..gSg..gSg..',
      '.gSRSggSRSg.',
      'gSRSRSSRSRSg',
    ],
    pedra: [
      '..000...',
      '.0JJJ00.',
      '0JJ9JJJ0',
      '0JJJJJJ0',
      '.000000.',
    ],
    vagalume: ['N'],
  };

  // chão: 16x16 com mato escuro, lama e pedrinhas (gerado com semente fixa)
  function tile(seed, a, b, c, d) {
    let s = seed; const r = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    const rows = [];
    for (let y = 0; y < 16; y++) {
      let row = '';
      for (let x = 0; x < 16; x++) {
        const n = Math.sin(x * 0.7 + seed) + Math.cos(y * 0.6 + seed * 2) + r() * 1.2;
        row += n > 1.6 ? c : n > 0.4 ? a : n > -0.6 ? b : d;
      }
      rows.push(row);
    }
    return rows;
  }
  ART.chao = tile(7, 'R', 'S', 'g', 'T');
  ART.agua = tile(3, 'V', 'W', 'w', 'V');

  const API = { PAL, ART };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.LMART = API;
})(typeof window !== 'undefined' ? window : globalThis);
