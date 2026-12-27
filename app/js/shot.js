// Reads a screenshot of the technician's meter app, right on the device. The numbers don't need the reader's engine. It knows three screens:
//   cap    a capacitor under load: the start winding's amps, the volts across it, the rated size, the variation, and the measured size
//   cool   the refrigerant side: suction on the left, liquid on the right. Pressure, temperature, saturation, superheat and subcooling
//   split  the air: return on the left, supply on the right. Dry bulb and wet bulb, with Delta T
// How: every name on those screens has a shape. Where one of the shapes turns up, the number that belongs to it is read by the shapes of
// its digits. The shapes were measured on the owner's own screenshots, 1189 across, and are the design's (readShot in its mockup).
// A box with dashes, LINK TOOL or SELECT has no digits in it, so nothing comes from it.
// The refrigerant's name can stand anywhere and in any type, so that one is read by the engine, from the print that's no part of a reading.
(RC => {
  // a name's shape: [how wide it is on a screen 1189 across, how wide for its height, how dark each little square of it is: 8 rows, a hex digit each]
  const WORDS = {
    // Capacitor Rated MFD
    rated: [284, 10.03, '07ba200000000000000000075020000000000007a93000000200000000095002a2008608aa36a96089131143002330024200241323b301420113100b54e014301c30042002395004e702d90d321963a8e100057b62e8b7087d16b84858c62d7c35c9200b32e057a74e71b7b54d7d5004ac07990d2109501ee000037a92c03b058d3b300854a0680595a0000bce4027a90e02e8a9860950049a2b590dbb29500ec4000e3692d04b6a1c3b300854a069069590000b3780e3590e02d2218609500495a9490d1009505b4dab2d9a92eac54c9c35da5852d91c9c2590000b30c3d9a90da29a953d9c500490e4490d1009ccb20021002012c1100111001201001100200010000100110201012002200110000010100101000111000000000002c000000000000000000000000000000000000000000000000000000000000000000000'],
    // MicroFarad Variation
    variation: [280, 13.01, '860001850680000000000000000048886000000000000000000000e4000820008200000000003b000000000002b0000000000000fe1007fa034000000000000000008d775000000000000000000000e4000c7004e100000000001600000000c00160000000000000fb600cba067018bb2557b02ab8108b00006bb700a3b529ba2008b7d40006c009a04ac91074a839018bb408fa62a005bb600a4bb4f6b02d8a08a09c4517e950d83ba08b3310434e30fc621529b08d47f40001f20e40343c70bd734e00637e06f423f04e54e50eb39df2e2888a08a0d50007c003f004f08edd60267e50f400047ac0c700e40000b74e00157c90b8004e00368f03f003f08a009a0e403ff297d28a08a0e50007b004f003f08b0003e74e50f300ab58c0c600d400006c9901d95b90b7004e07d56f03f003f09a008a0e403ff24ec08a08a0ba0217b001e509c08b0006d02f50f300e609c09b03f400001ed402f21c90b7004e0b906f02f203f05e21d70e403fe10d607907902cfe36a0004dfc207a0002deba40d3007ed7b02cfab400000ac000aec880a6004d05ed8d00bf93d008ee900d303d'],
    // Amperage of Motor Start Winding
    amps: [457, 16.15, '009200000000000000000000000000000000000000000008c500940058000000100000000000018a60100000000001000170190082a000000002b0b100000000004c80022303201131002300212033001432023000003300d4000ea00cd003300b41033002130088230c3114201131a5100d04e41d04021400043c0402141004330a4d01e9cb8e17c8d26b8a0db538991c6d55b8a000b9b74e8100db139d08aa93e829aa90db6006b204e8267c44ca5d9300a48884a1c0d99b0b9ac0d0aa8d0a7b91e4b41d0680b377095c97e0e10168c2c0c2b97e001d01d0d1000d7694d0e00e0c10e00e0d100005c80e0037b74b00b200067c1c861c0d11d1d02c0d0a40c1c2866b89a1c0680a377095b5220e00b53c0b950b522001d01d0d1000d1bb1d0e10e0c10e00e0d0000000e0e02d2874900b20002cb0bc21c0d00d1d02c0d0a30c17a71c300d2c0680a37c9d15c980e00aa9c0dba34c980009ac60d1000d0b71d07bb80aa37bb80d00008ab90ca4d9b749009b4000d707d01c0d00d0aa9c0d0a30c19ba610001010010107620001200100020167159012000002100100001010010012000200110010000022000201201010002000010001001010010020101010012b12d0000000000000760000000000000003bab3000000000000000000000000000000000000000000000000000000000000000000000000000000000000000001baa6'],
    // Voltage Across Capacitor
    volts: [336, 11.92, '910180000086020000000000000000001a200000000000000000000000029b80000000000000000000b1110000000009506802410862b3024200443014200006c7001421232033002420241000c613014201142003410044040772024102144a0b33c7d1867d7087d1989a1c7c2000b3c01d873da399992d773c76003c000077d26c7d3288b0a981d1ca45b8c0ab80d2d095086863b0058d3b3685c8b6002d5c368003b00e00e1d822d71004b000047c568077168d1d000d0950b30b4a5008a8086096863b06a1b35b815a221008a7a969003a00e00e006d017b001e1004b2a569087a62d1e000d0950b40b3a4003f302c9c1861d94c9c37cb71b9a200d201d2ca93a007bb72a9b49a90007daa3d9c56dad29a9c09ba1d06c64cab0a4000100002001001201111c11d0021000100010021010001100120022000001210110068210020100210100210120010000000000000000000000aaa700000000000000000000000000000000000000000000680000000000000000000000000'],
    // Enter capacitance from capacitor data tag
    tag: [715, 19.20, '9991000001000000000000000000000000000000000701000000000000000000000088100000000000000000000000000000000000000520100000000000000810000010000000010000000000a00021410a3103201140001420241022300142002412093114201142002410330001b21140141011411400000330141021400032001412166102300222000239103302920241000a3114200333b330a75a2b519593795001a54065a0b668054a15852a1b5144a25a5b159527676003b46a51a5a25a5b768000965054b0975a045942a537398367590a7300585d135764b40659002b5154a18588c660a00a0a02c797740004600047b0a00a036b2a000a090026a455073a000b77a000a065055037550910a001900036b1910922696730073640a00a1a0000a10911678180057b000a0036a3a146a000a00a0a019110730004600750a0b00a29182a000a0901a16454073a100a111000a064055037550900a001a004819191092b146730073640a00a0a0000a1091a228180740a000a0291734960c881a00a08719772730001a65687b0b7872a6b24972a0773b6a45407349636864000a06401a6a2550900a0008773a6b198790b6962a647339358780a0000496c1a6880b5687a000873a6a36a95111010010020022010000002102110a12001200012010020120000010012001200001000000200000100100002101100912001200002010021012001000001110020101202110000201201a00b000000000000000000000000000000a000000000000000000000000000000000000000000000000000000000000000009100000000000000000000000000000000000000000000000000009887'],
    // Pressure
    pressure: [117, 5.67, 'fffd50000000000000000000000000000000000000000f528f1000200021000021000210000000000002000200f402f35baf32dde705ede51ceeb0a900a90a8de05ede4f639e05f710b903f1aa0114f1010a900a90ae411e506dfeeb305e000fcaaf45eb501ce810a900a90aa003fbabff400005d000e74441017e7005cd0a900b90a9003f5444f400005d000ab1030310a92205f09c13e90a9000d8013e400005c0001bffb08eec23efe602cfc980980003cfe8'],
    // Temperature
    temp: [175, 6.57, 'cded700000000000000000000000000000000500000000000000003b0017830649459306485006940538148713e82610623473188203b00973d0c94f76d0b94d2793d29c5143972f31c30b36d62b64c03b00dbae2c30e11e0b3095bcad4960079b90e00c30b36900faae03b00c3000c30e11e0b50b4a50009504c0790e00c30d36800e10003b004cba0b30d11e0bbcb02cbb19502daa80bc37dbc368005cb9000000010000000000b3100001000000010000100100000000010000000000000000000b3000000000000000000000000000000000'],
    // Vapor Saturation
    vapor: [230, 8.29, 'a101b0000000000000000000008cc30000021000000000000000301c000000000086059046303263004610326102d01015611b7231041225136403c50401550042623b0a4075d19b6d27b6d19c7001d710267b2c83a40b37c8165b46d61d0b88a0d97d0d2d0179e296096b30a596000018d2289d0b30a40b3780059c63b01d1e00e1d20e08b80880c2970a5b40b49500000087b51d0b30a40c37703c1863b01d0e00e0d10e02f305cac29cac14cab0950003cac29b9c08c56dad37702d9b61da1d07cc70d10e001000110095100001000000001200010000100110000001100011000011000001000000000096000000000000000000000000000000000000000000000000000000'],
    // Liquid Saturation
    liquid: [229, 8.16, '9000a2000000000075000950018b80000002000000000000000200b1000000000e0004103320210212202495006913014302c302012022203400c3140034002141e000b27b8e1950b3863d7d5004c30067c47d72b04a1da447984e72d17b8b0ca8ce000b2c30c1950b386860950004ca037b73b02b04a1e00279b0e00d1d20c2c30ee000b2b30c1950c3868709500000d3d2873b02c05a1d00d44b0e00d1c20d2c20efbb4b26c9e15cad3863d9c5007bab1d9b71d91daba1d00b99b0ba3d15ca90c20e111010011c1011101001100000220012000120020101000201002010012001001000000000c1000000000000000000000000000000000000000000000000000000'],
    // Actual Superheat
    superheat: [234, 8.28, '0093000000200000000000490006ba20000000000000000009500000000000002005c9001431c3030030143049002d231210202141003400223964200240014302c30a4d01d875e71e02c067c449001d500a40c28b7d16a8a0db59c7d15b7b067c47d71e5b54a001d00e02c047b64900029c1a40c286095c98e0e00960b3aa8e137b73b06b79a4a001d00e03c2d286490000096a40d2860a4b5220e00950a3a6222d2873b0c300d2ca90d91baac1d9b649003bac26cad28cac15c980e00950a33c991d9b71d9100010021012002010120001000120001110852000120010010010012101200012000000000000000000000000000000000000850000000000000000000000000000'],
    // Actual Subcooling
    subcooling: [241, 8.57, '00930000002000000000001d0003aa4000003b00000000000000000591b000000000004c9001431c313003004301d000d322120123b33001430142001420590402141014430a4d10c884e72d10e057a71d000b810590683e8b61d871d8c42d7c3591d0ca8c0b6b91e5b54b000e00d10e027aa1d00017d5590683c03b59005904a68059591d0d20e0d1866b89b3b000e00d11e0e35a1d000004a5a0783c04b5a005905a68069591d0d10e08a70c300d2baa0ca39bad0c9aa1d000cac52d9b83dad51ca91cac31c9c2591d0d10e0abb610001002100200211002010100012100120101110002100210002000101010013a12d00000000000000000000000000000000000000000000000000000000000000001baa6'],
    // Dry Bulb
    dry: [114, 4.01, 'aa83000000000003aa81000002c0e000e24d312332013005a298120122c0e240e00684da5c068005b5a53b0592c0e99ae00694b00b3b3005c7b63b0592c0e10ee00a64a0059c0005905b3b0692c0e11efbc804a000e60005dbd51d9b92c0dab81100001000d100001100012010101120000000003c7000000000000000000000'],
    // Wet Bulb
    wet: [120, 5.62, '8200740055000000000000038885000000000f32f1000b701fb00c60000000c000006e78e800000000f32f10007b05be01f206bb409fa60006d008b07500a30f32f6ba13e097c44d05d35e16f420006e78d40b800e40f32f93bb0e3d3888a0ac77e44e000006e88d70b800e40f32f204e0b9e04cb60ab66624e000006d005e0b800e40f32f204f07ea00ee206d10203f100006d22ac0aa05f40f32f709c03e500ac0009eec00bf80005eedb303deab40d31d9ed3'],
    // Delta T
    delta: [93, 4.27, '88861000000008a0000000000000488888f97be200000008a039000000000048ae88f300ab007ba208a2bda329ba2000006d00f3005e07c27d08a19b41152ab000006d00f3004f0ca78f18a08a00047ac000006d00f3008c0ca66618a08a00bb58c000006d00f526e509b10208a07b00e50ac000006d00eedb4001aeea08903de47ed7b000005b00']
  };
  // the digits 0 to 9, 10 squares wide and 14 high, and how wide each one is for its height
  const DIGITS = [
    '006cffc60009ffffff803ffe66eff28ff7007ff8cff3003ffceff1001ffefff0000ffffff0000fffeff1001ffecff3003ffc8ff7007ff92ffe66eff308ffffff90006cffc600',
    '000007efff0005dfffff04cfffffff9fffe8ffff2df813ffff012004ffff000004ffff000004ffff000004ffff000004ffff000004ffff000004ffff000004ffff000004ffff',
    '029dffd7107fffffffb08ffa78eff50830008ff80000007ff8000000cff4000008ffb000007ffd100007ffd100007ffc100007ffb100008ffe777777ffffffffffffffffffff',
    '17beffd810bfffffffd13eb657eff70200007ff80000008ff5003559ff9000cfffe60000aeefffb1000002bffa0000003ffe0000006ffee96447eff9ffffffffd17beffec710',
    '000008ff6000003fff600000cfff600007fdff60002ef7ff6000bf85ff6005fd15ff601ef405ff60afc337ff83ffffffffffffffffffff222226ff72000005ff60000005ff60',
    '3ffffffff04ffffffff05ffc7777707ff80000008ff60000009ffeffe920afffffffe2287569fffb0000006ffe0000003fff1000007ffdeb7669fff7ffffffffb07beffeb500',
    '0004adffe000affffff009ffc744503ffb0000008ff2000000cfd4cffc40efdefffff3fffc43affbfff2001ffedff0000effaff5002ffd4ffe65cff808ffffffd1005bffd810',
    'ffffffffffffffffffff7777779ffb0000009ff4000001ffc0000008ff6000001efe1000006ff8000000dff2000005ffa000000cff3000004ffc000000aff5000002ffe00000',
    '018dffd8101dffffffd17ffb22bff78ff5004ff85ffa00aff50affdcff9000affff80008ffffff707ffb13dff7dfe1001efeffd0000cffcff8227ffc4fffffffe303adffd920',
    '018dfeb5001dffffff808ffc56eff4dff2005ffaffe0000ffeeff1001fffbff923cfff4ffffffdfe05dffd4dfc0001102ff9000000aff305446cffa00ffffffb100effda5000'
  ], WIDE = [0.68, 0.49, 0.69, 0.67, 0.75, 0.66, 0.69, 0.72, 0.68, 0.68];

  const dots = hex => Float32Array.from(hex, c => parseInt(c, 16) / 15), NAMES = Object.entries(WORDS).map(([name, [wide, ratio, hex]]) => ({ name, wide, ratio, dots: dots(hex) })), NUMBERS = DIGITS.map(dots);
  // how alike two shapes are: 1 is the same, 0 has nothing in common
  const alike = (a, b) => {
    const n = a.length; let x = 0, y = 0, p = 0, q = 0, r = 0;
    for (let i = 0; i < n; i++) { x += a[i]; y += b[i]; } x /= n; y /= n;
    for (let i = 0; i < n; i++) { const u = a[i] - x, v = b[i] - y; p += u * v; q += u * u; r += v * v; }
    return p / Math.sqrt(q * r || 1);
  };

  // ---- the picture in black and white, and every separate shape in it: { x0, y0, x1, y1, w, h }. light: white print on a dark color instead
  const look = (cv, light) => {
    const W = cv.width, H = cv.height, px = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data, dark = new Uint8Array(W * H), gray = new Uint8Array(W * H), up = [], box = [];
    for (let i = 0, j = 0; j < px.length; i++, j += 4) { const g = .3 * px[j] + .59 * px[j + 1] + .11 * px[j + 2]; gray[i] = g; dark[i] = g < 165 === !light ? 1 : 0; }
    // row by row: a run of dark dots belongs to the shape it touches in the row above. One that touches two makes them one
    const root = x => { while (up[x] !== x) x = up[x] = up[up[x]]; return x; }; let above = [];
    for (let y = 0; y < H; y++) {
      const row = []; let q = 0;
      for (let x = 0, o = y * W; x < W; x++) {
        if (!dark[o + x]) continue;
        const a = x; while (x < W && dark[o + x]) x++;
        let n = -1; while (q < above.length && above[q][1] < a) q++;
        for (let z = q; z < above.length && above[z][0] < x; z++) {
          const r = root(above[z][2]); if (n < 0) { n = r; continue; } if (r === n) continue;
          up[r] = n; const A = box[n], B = box[r]; A[0] = Math.min(A[0], B[0]); A[1] = Math.min(A[1], B[1]); A[2] = Math.max(A[2], B[2]); A[3] = Math.max(A[3], B[3]); A[4] += B[4];
        }
        if (n < 0) { n = up.length; up.push(n); box.push([a, y, x, y + 1, 0]); }
        const A = box[n]; A[0] = Math.min(A[0], a); A[2] = Math.max(A[2], x); A[3] = y + 1; A[4] += x - a; row.push([a, x - 1, n]);
      }
      above = row;
    }
    return { W, H, dark, gray, shapes: box.filter((b, i) => up[i] === i && b[4] > 5).map(([x0, y0, x1, y1]) => ({ x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 })) };
  };
  // a part of it in N by M squares: how dark each one is
  const squares = ({ W, dark }, b, N, M) => {
    const g = new Float32Array(N * M), w = b.x1 - b.x0, h = b.y1 - b.y0;
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) {
      const y0 = b.y0 + j * h / M, y1 = b.y0 + (j + 1) * h / M, x0 = b.x0 + i * w / N, x1 = b.x0 + (i + 1) * w / N; let s = 0;
      for (let y = Math.floor(y0); y < y1; y++) { const part = Math.min(y + 1, y1) - Math.max(y, y0); for (let x = Math.floor(x0); x < x1; x++) if (dark[y * W + x]) s += part * (Math.min(x + 1, x1) - Math.max(x, x0)); }
      g[j * N + i] = s / ((y1 - y0) * (x1 - x0));
    }
    return g;
  };

  // ---- print: letters that stand in a row, each row with n, how many shapes it has
  const rows = pic => {
    const letters = pic.shapes.filter(c => c.h <= 44 && c.w <= 64).sort((a, b) => a.x0 - b.x0), out = []; if (letters.length > 6000) return out; // a photo of something, not a screen
    for (const c of letters) {
      const l = out.find(l => c.x0 - l.x1 <= 17 && c.y0 < l.y1 + 2 && c.y1 > l.y0 - 2);
      if (l) { l.x0 = Math.min(l.x0, c.x0); l.y0 = Math.min(l.y0, c.y0); l.x1 = Math.max(l.x1, c.x1); l.y1 = Math.max(l.y1, c.y1); l.n++; } else out.push({ x0: c.x0, y0: c.y0, x1: c.x1, y1: c.y1, n: 1 });
    }
    return out;
  };
  // the names: a row that has the shape of one of them. Each one gets u, how large it is here against the size it was measured at, and cx, its middle
  const names = pic => {
    const out = [];
    for (const l of rows(pic)) {
      const w = l.x1 - l.x0, ratio = w / (l.y1 - l.y0); let best = null; if (w < 60 || ratio < 3) continue;
      for (const n of NAMES) if (Math.abs(ratio / n.ratio - 1) <= .09) { const s = alike(squares(pic, l, n.dots.length / 8, 8), n.dots); if (s > .8 && (!best || s > best.s)) best = { s, n }; }
      if (best) out.push({ ...l, name: best.n.name, u: w / best.n.wide, cx: (l.x0 + l.x1) / 2 });
    }
    return out;
  };

  // ---- the number that belongs to a name. It stands above it, and only the measured size stands under its line, on the left
  // a digit that touches the line around its box: only what's between the lines
  const between = ({ W, dark }, c, tall) => {
    if (c.h <= 1.25 * tall) return c;
    const fine = [], b = [0, 0]; let from = -1;
    for (let x = c.x0; x < c.x1; x++) { let run = 0, most = 0; for (let y = c.y0; y < c.y1; y++) { run = dark[y * W + x] ? run + 1 : 0; most = Math.max(most, run); } fine.push(most < 1.2 * tall); }
    fine.push(false); fine.forEach((ok, i) => { if (ok && from < 0) from = i; if (!ok && from >= 0) { if (i - from > b[1] - b[0]) { b[0] = from; b[1] = i; } from = -1; } }); if (b[1] - b[0] < .2 * tall) return null;
    const z = { x0: c.x0 + b[0], x1: c.x0 + b[1], y0: 1e9, y1: 0 }, any = x => { for (let y = z.y0; y < z.y1; y++) if (dark[y * W + x]) return true; return false; };
    for (let y = c.y0; y < c.y1; y++) for (let x = z.x0; x < z.x1; x++) if (dark[y * W + x]) { z.y0 = Math.min(z.y0, y); z.y1 = y + 1; }
    while (z.x1 > z.x0 && !any(z.x1 - 1)) z.x1--;
    return { ...z, w: z.x1 - z.x0, h: z.y1 - z.y0 };
  };
  const number = (pic, l) => {
    const u = l.u, big = l.name === 'amps' || l.name === 'volts', tag = l.name === 'tag', cx = tag ? l.x0 + 245 * u : l.cx, half = (big || l.name === 'delta' ? 300 : 215) * u, tall = (big ? 104 : tag ? 84 : 65) * u;
    const y0 = tag ? l.y1 + 20 * u : l.y0 - (big ? 160 : 112) * u, y1 = tag ? l.y1 + 200 * u : l.y0 - 3 * u, thin = c => c.w < .13 * c.h; // the cursor of a box that's being typed in
    const near = pic.shapes.filter(c => c.x0 >= cx - half && c.x1 <= cx + half && c.y1 > y0 && c.y0 < y1 && c.h < 2 * tall).map(c => between(pic, c, tall)).filter(c => c && c.y0 >= y0 && c.y1 <= y1), high = near.reduce((m, c) => thin(c) ? m : Math.max(m, c.h), 0); if (high < 40 * u) return null;
    // the digits are all as tall as the tallest thing there. A unit is smaller
    const D = near.filter(c => !thin(c) && c.h > .88 * high).sort((a, b) => a.x0 - b.x0), base = Math.max(...D.map(c => c.y1)), first = D[0].x0, end = D[D.length - 1].x1; let t = '', low = 1;
    const point = near.filter(c => c.h < .34 * high && c.w < .34 * high && Math.abs(c.y1 - base) < .1 * high && c.x0 > first && c.x1 < end); if (point.length > 1) return null;
    const minus = near.some(c => c.w > 1.4 * c.h && c.h < .3 * high && c.x1 <= first + 2 && first - c.x1 < .5 * high && c.y1 < base - .2 * high && c.y0 > base - .65 * high);
    for (const c of D) {
      if (point.length && !t.includes('.') && c.x0 > point[0].x0) t += '.';
      const g = squares(pic, c, 10, 14); let best = -1, digit = 0; NUMBERS.forEach((n, i) => { const s = alike(g, n) - Math.abs(c.w / c.h / WIDE[i] - 1) * .6; if (s > best) { best = s; digit = i; } }); low = Math.min(low, best); t += digit;
    }
    // anything that isn't clearly a digit, and there's no number
    return low < .7 ? null : { t: (minus ? '-' : '') + t, low, x0: first, y0: Math.min(...D.map(c => c.y0)), x1: end, y1: base };
  };

  // ---- what of the picture shows beside the numbers
  // from a spot in a box to the box's edge, where the color changes: how far, or 0 when there's none that near
  const edge = ({ W, H, gray }, x, y, dx, dy, most) => { x = Math.round(x); y = Math.round(y); const g = gray[y * W + x]; for (let i = 1; i < most; i++) { const p = x + dx * i, q = y + dy * i; if (p < 0 || q < 0 || p >= W || q >= H) return 0; if (Math.abs(gray[q * W + p] - g) > 5) return i; } return 0; };
  // the boxes those numbers stand in, with a little of the screen around them: [x0, y0, x1, y1]. A photo has no clear edges, so there it's
  // what's usual
  const boxes = (pic, N) => {
    let x0 = .05 * pic.W, y0 = pic.H, x1 = .95 * pic.W, y1 = 0;
    for (const n of N) {
      const u = n.l.u, tag = n.l.name === 'tag', low = tag ? n.y1 : n.l.y1, x = tag ? (n.x0 + n.x1) / 2 : n.l.cx, find = (y, dx, dy, most) => { const d = edge(pic, x, y, dx, dy, most * u); return d && d + 14 * u; }, over = n.y0 - 7 * u, under = low + 7 * u;
      y0 = Math.min(y0, n.y0 - 46 * u, over - find(over, 0, -1, 90)); y1 = Math.max(y1, low + (tag ? 38 : 26) * u, under + find(under, 0, 1, 90));
      x0 = Math.min(x0, x - find(under, -1, 0, 600)); x1 = Math.max(x1, x + find(under, 1, 0, 600));
    }
    const side = Math.max(0, Math.min(x0, pic.W - x1)); return [side, Math.max(0, y0), pic.W - side, Math.min(pic.H, y1)]; // as much on the left as on the right
  };

  // ---- what's on the picture, at the size it has here. want: the number that was asked for, so its screen goes first.
  // Hands back { kind, v: the numbers as text, own: the ones the screen worked out by itself, fits: do they fit together, part and marks:
  // where to look, in shares of the picture }, or null
  const GIVES = { cap: ['rated', 'measured', 'amps', 'volts'], cool: ['suction', 'head', 'suctionLine', 'liquidLine'], split: ['returnAir', 'supplyAir', 'wetBulb', 'supplyWet'] };
  const SIDES = { pressure: ['suction', 'head'], temp: ['suctionLine', 'liquidLine'], dry: ['returnAir', 'supplyAir'], wet: ['wetBulb', 'supplyWet'] };
  const read = (cv, want) => {
    const pic = look(cv), { W, H } = pic, at = {};
    for (const l of names(pic)) {
      // one that's in the middle belongs to neither side
      if (SIDES[l.name] && Math.abs(l.cx / W - .5) < .1) continue;
      const key = SIDES[l.name] ? SIDES[l.name][l.cx > W / 2 ? 1 : 0] : l.name === 'tag' ? 'measured' : l.name; if (at[key]) continue;
      const n = number(pic, l); if (n) at[key] = { ...n, l };
    }
    let best = null;
    for (const kind in GIVES) {
      // the measured size is enough. Without it, it's worked out from the amps and the volts
      const keys = GIVES[kind].filter(k => at[k] && !(kind === 'cap' && (at.measured ? /amps|volts/ : /measured/).test(k))); if (!keys.length) continue;
      const s = keys.length + (GIVES[kind].includes(want) ? 9 : 0); if (!best || s > best.s) best = { s, kind, keys };
    }
    if (!best) return null;
    // the screen does its own math, so that catches a digit that was read wrong. (2652 is 1,000,000 / (2 x pi x 60): microfarads from the
    // amps and the volts at 60 Hz, the same as in js/rules/capacitor.js)
    const v = k => at[k] ? parseFloat(at[k].t) : NaN, near = (a, b, by) => isNaN(a) || isNaN(b) || Math.abs(a - b) <= by, FITS = {
      cap: () => near(v('measured'), 2652 * v('amps') / v('volts'), .02 * v('measured') + .1) && near(v('variation'), (v('measured') / v('rated') - 1) * 100, .06 / v('rated') * 100 + .1),
      cool: () => near(v('superheat'), v('suctionLine') - v('vapor'), .16) && near(v('subcooling'), v('liquid') - v('liquidLine'), .16), split: () => near(v('delta'), v('returnAir') - v('supplyAir'), .16)
    };
    const N = best.keys.map(k => at[k]), [x0, y0, x1, y1] = boxes(pic, N), text = keys => Object.fromEntries(keys.map(k => [k, at[k].t]));
    return { kind: best.kind, v: text(best.keys), own: text(['vapor', 'liquid', 'superheat', 'subcooling', 'delta', 'variation'].filter(k => at[k])), fits: FITS[best.kind](), low: Math.min(...N.map(n => n.low)), part: [x0 / W, y0 / H, (x1 - x0) / W, (y1 - y0) / H], marks: N.map(n => [(n.x0 - 11) / W, (n.y0 - 14) / H, (n.x1 - n.x0 + 22) / W, (n.y1 - n.y0 + 28) / H]) };
  };
  // the same at a few sizes, because a screenshot isn't always as wide as the ones the shapes were measured on: a phone's as it is, one that
  // was made smaller when it was sent, and an iPad's. The page gets a moment in between
  const sized = (cv, w) => {
    const h = Math.max(1, Math.round(cv.height * w / cv.width)), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    c.width = w; c.height = Math.min(4200, h); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(cv, 0, 0, w, h); return c;
  };
  // how much one look gave. A capacitor's measured size says as much as its amps and volts together, and a little better
  const much = ({ kind, v }) => kind === 'cap' ? (v.rated ? 2 : 0) + (v.measured ? 2 : v.amps && v.volts ? 1.5 : .5) : Object.keys(v).length;
  const scan = async (cv, want) => {
    const W = cv.width, H = cv.height, sizes = [1189, 860, 620, 1500]; if (W > 1600) sizes.push(Math.min(W, 2752)); let best = null;
    for (const w of sizes) {
      await new Promise(ok => setTimeout(ok, 0));
      const c = sized(cv, w), r = read(c, want), cut = c.height / Math.max(1, Math.round(H * w / W)); c.width = c.height = 0; if (!r) continue;
      if (!best || much(r) > much(best)) best = { ...r, part: [r.part[0], r.part[1] * cut, r.part[2], r.part[3] * cut], marks: r.marks.map(m => [m[0], m[1] * cut, m[2], m[3] * cut]), size: w };
      // that's it, but a tiny picture or a capacitor without its rated size may show more at another size
      if (W >= 540 && !(best.kind === 'cap' && !best.v.rated)) break;
    }
    return best;
  };

  // ---- the refrigerant. All the print on the screen that isn't the name of a reading, dark and light, one piece under the other on white and
  // brought to one size: that's little for the engine to read, and it stands clear of the buttons and lines around it
  const prints = (cv, size) => {
    const c = sized(cv, size), out = [], k = cv.width / size;
    for (const light of [false, true]) {
      const pic = look(c, light), known = light ? [] : names(pic), { W, H, dark } = pic;
      // what's right around it is of the other color, or it's a hole in a letter or a piece of a drawing
      const alone = l => { let on = 0, all = 0; for (let y = l.y0 - 4; y < l.y1 + 4; y++) for (let x = l.x0 - 4; x < l.x1 + 4; x++) { if (y >= l.y0 - 1 && y <= l.y1 && x >= l.x0 - 1 && x <= l.x1 || x < 0 || y < 0 || x >= W || y >= H) continue; all++; on += dark[y * W + x]; } return on < .12 * all; };
      for (const l of rows(pic)) if (l.n > 2 && l.n < 40 && l.y1 - l.y0 > 11 && l.x1 - l.x0 > 1.5 * (l.y1 - l.y0) && alone(l) && !known.some(n => n.x0 === l.x0 && n.y0 === l.y0)) out.push({ ...l, light });
    }
    c.width = c.height = 0; const list = out.sort((a, b) => a.y0 - b.y0).slice(0, 40).map(l => ({ l, z: Math.min(4, 44 / (l.y1 - l.y0)) })); if (!list.length) return null;
    const strip = document.createElement('canvas'), x = strip.getContext('2d', { willReadFrequently: true }); let y = 26; strip.width = Math.ceil(Math.max(...list.map(({ l, z }) => (l.x1 - l.x0) * z))) + 60; strip.height = list.reduce((h, { l, z }) => h + (l.y1 - l.y0) * z + 34, 40);
    x.fillStyle = '#fff'; x.fillRect(0, 0, strip.width, strip.height); x.imageSmoothingQuality = 'high';
    for (const { l, z } of list) {
      const w = l.x1 - l.x0 + 6, h = l.y1 - l.y0 + 6, at = [(l.x0 - 3) * k, (l.y0 - 3) * k, w * k, h * k, 26, y, w * z, h * z];
      // white print is turned around: over white, "difference" makes dark out of light
      x.globalCompositeOperation = l.light ? 'difference' : 'source-over'; x.drawImage(cv, ...at); x.globalCompositeOperation = 'source-over'; plain(x, 26, Math.floor(y), Math.ceil(w * z), Math.ceil(h * z)); y += (l.y1 - l.y0) * z + 34;
    }
    return strip;
  };
  // black on white, whatever the two colors were: the one there's most of on the bright side becomes white, the darkest one black
  const plain = (x, left, top, w, h) => {
    const im = x.getImageData(left, top, w, h), px = im.data, many = new Uint32Array(256), g = new Uint8Array(w * h); let lo = 0, seen = 0, back = 255;
    for (let i = 0, j = 0; i < g.length; i++, j += 4) { g[i] = .3 * px[j] + .59 * px[j + 1] + .11 * px[j + 2]; many[g[i]]++; }
    while (lo < 255 && (seen += many[lo]) < .02 * g.length) lo++;
    for (let v = 255; v > lo + 20; v--) if (many[v] > many[back] || back === 255 && !many[255]) back = v;
    for (let i = 0, j = 0; i < g.length; i++, j += 4) px[j] = px[j + 1] = px[j + 2] = Math.max(0, Math.min(255, 255 * (g[i] - lo) / Math.max(20, back - lo - 12)));
    x.putImageData(im, left, top);
  };
  // the name of a refrigerant in a line of print, as it's written: R-410A, R410A, 410A. A digit the engine took for a letter counts as the digit.
  // Without the R in front, it takes the letter behind it
  const DIGIT = { O: 0, Q: 0, D: 0, I: 1, L: 1, Z: 2, S: 5, B: 8, G: 6 }, REFR = /(^|[^A-Z0-9])(R\s?[-–—.]?\s?)?([0-9OQDILZSBG]{2,3}?)\s?(A|C|[8B]{1,2})?(?![A-Z0-9])/g;
  const refrigerant = lines => {
    const got = new Set();
    for (const t of lines) for (const m of String(t).toUpperCase().matchAll(REFR)) {
      const n = m[3].replace(/\D/g, c => DIGIT[c]), end = (m[4] || '').replace(/^[8B]+$/, 'B'); if (!m[2] && !end || !/\d/.test(m[3])) continue;
      const name = `R-${n}${end}`, k = RC.pt.ORDER.find(r => RC.pt.name(r) === name); if (k) got.add(k); else if (m[2] && n.length === 3 && /^[1-5]/.test(n)) got.add(name);
    }
    return got.size === 1 ? [...got][0] : ''; // two of them: a list to pick from, so it doesn't say which
  };
  // which one a picture has: a key of the app's own chart (410), the name of another one (R-404A), or ''. size: the one it was read at. The whole
  // screen only when that print doesn't have it
  const which = async (cv, size, file, o) => {
    const strip = prints(cv, size), got = strip ? refrigerant(await RC.reader.print(strip, o)) : ''; if (strip) strip.width = strip.height = 0;
    return got || refrigerant((await RC.reader.lines(file, o)).map(l => l.t));
  };
  RC.shot = { GIVES, read, scan, prints, refrigerant, which };
})(window.RC = window.RC || {});
