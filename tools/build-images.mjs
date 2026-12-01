// Genera la imaginería de FORMA como SVG: una sola figura, una sola luz (alta, desde la
// izquierda), un mismo fondo de estudio y el mismo grano en todas las imágenes.
// Uso: node tools/build-images.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { products, looks, byId } from '../js/data.js';

const OUT = new URL('../assets/img/', import.meta.url);
mkdirSync(OUT, { recursive: true });

const SKIN = '#C3A28A';
const HAIR = '#28241F';
const SHOE = '#1A1917';

const sh = (d, c) => `<path d="${d}" fill="${c}"/><path d="${d}" fill="url(#sh)"/>`;
const ln = (d, o = 0.18, c = '#000', w = 1.6, extra = '') =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-opacity="${o}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const stitch = (d, o = 0.35, c = '#fff', w = 1.4) => ln(d, o, c, w, 'stroke-dasharray="5 4"');

// Mezcla un color hex con blanco (t>0) o negro (t<0).
function tint(hex, t) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) =>
    Math.round(t >= 0 ? v + (255 - v) * t : v * (1 + t)),
  );
  return '#' + ch.map((v) => v.toString(16).padStart(2, '0')).join('');
}
const isLight = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 > 150;
};

// ───────────────────────── prendas (coordenadas de la figura) ─────────────────────────
const G = {
  voladizo: {
    z: 4,
    draw: (c) => `
      ${sh('M300 248 L270 254 L282 512 L318 510 L330 300 Z', c)}
      ${sh('M500 248 L530 254 L518 512 L482 510 L470 300 Z', c)}
      ${sh('M258 236 L542 236 L543 258 L514 261 L516 548 L284 548 L286 261 L257 258 Z', c)}
      <path d="M372 236 L400 338 L390 236 Z" fill="#fff" fill-opacity=".05"/>
      ${ln('M370 236 L400 338 L430 236', 0.22, '#fff', 1.6)}
      ${ln('M400 338 L406 548', 0.45, '#000', 2.2)}
      ${ln('M258 258 L300 258 M500 258 L542 258', 0.16, '#fff', 1.2)}
      ${ln('M312 446 L362 446 M440 446 L490 446', 0.4, '#000', 2)}
      ${ln('M282 512 L318 510 M482 510 L518 512', 0.25, '#fff', 1.2)}
      <circle cx="414" cy="384" r="5.5" fill="#121110"/><circle cx="414" cy="444" r="5.5" fill="#121110"/>
      <circle cx="412.5" cy="382.5" r="1.6" fill="#fff" fill-opacity=".25"/><circle cx="412.5" cy="442.5" r="1.6" fill="#fff" fill-opacity=".25"/>`,
  },
  pilar: {
    z: 2,
    draw: (c) => `
      ${sh('M331 448 L469 448 L477 873 L406 873 L400 566 L394 873 L323 873 Z', c)}
      ${sh('M332 428 L468 428 L469 449 L331 449 Z', tint(c, -0.06))}
      ${ln('M362 452 L360 870 M438 452 L440 870', 0.13, '#000', 1.6)}
      ${ln('M365 452 L363 870', 0.18, '#fff', 1)}
      ${ln('M400 449 L400 566', 0.2, '#000', 1.2)}
      ${ln('M352 432 L352 452 M448 432 L448 452 M400 430 L400 450', 0.22, '#000', 3)}`,
  },
  reticula: {
    z: 1,
    draw: (c) => `
      ${sh('M326 240 L301 262 L292 508 L322 510 L337 292 Z', c)}
      ${sh('M474 240 L499 262 L508 508 L478 510 L463 292 Z', c)}
      <path d="M326 240 L301 262 L292 508 L322 510 L337 292 Z M474 240 L499 262 L508 508 L478 510 L463 292 Z" fill="url(#grid)"/>
      ${sh('M322 236 L478 236 L488 262 L474 478 L326 478 L312 262 Z', c)}
      <path d="M322 236 L478 236 L488 262 L474 478 L326 478 L312 262 Z" fill="url(#grid)"/>
      ${sh('M378 230 L400 254 L422 230 L413 222 L400 238 L387 222 Z', tint(c, -0.04))}
      ${ln('M400 254 L400 478', 0.2, '#000', 1.2)}
      ${ln('M294 492 L322 494 M478 494 L506 492', 0.2, '#000', 1.2)}
      ${[290, 330, 370, 410].map((y) => `<circle cx="404" cy="${y}" r="2.4" fill="#fff" stroke="#000" stroke-opacity=".2"/>`).join('')}`,
  },
  fuste: {
    z: 2,
    draw: (c) => {
      let fl = '';
      for (let i = 1; i < 10; i++) {
        const xt = 340 + i * (120 / 10);
        const xb = 314 + i * (172 / 10);
        fl += ln(`M${xt} 436 L${xb} 860`, 0.22, '#000', 1.6) + ln(`M${xt + 3} 436 L${xb + 4} 860`, 0.08, '#fff', 1.4);
      }
      return `
      ${sh('M344 230 L456 230 L468 262 L460 432 L488 862 L312 862 L340 432 L332 262 Z', c)}
      ${fl}
      ${ln('M340 432 L460 432', 0.3, '#000', 1.6)}
      ${ln('M346 232 Q400 246 454 232', 0.2, '#000', 1.4)}`;
    },
  },
  arco: {
    z: 4,
    hidesHands: true,
    draw: (c) => `
      ${sh('M296 238 C340 223 460 223 504 238 C550 360 550 604 494 772 L306 772 C250 604 250 360 296 238 Z', c)}
      ${ln('M302 252 C286 360 292 468 314 528', 0.16, '#000', 1.6)}
      ${ln('M498 252 C514 360 508 468 486 528', 0.16, '#000', 1.6)}
      ${ln('M300 528 L338 520 M500 528 L462 520', 0.18, '#000', 1.6)}
      <path d="M370 232 L400 304 L430 232 L414 226 L400 262 L386 226 Z" fill="${tint(c, -0.1)}"/>
      ${ln('M400 304 C404 480 404 640 400 772', 0.35, '#000', 2)}
      ${ln('M300 640 Q400 584 500 640', 0.22, '#000', 1.6)}
      ${stitch('M300 650 Q400 594 500 650', 0.3)}
      ${ln('M306 772 L494 772', 0.25, '#000', 2)}`,
  },
  dintel: {
    z: 1,
    draw: (c) => `
      ${sh('M300 238 L262 300 L298 318 L326 276 Z', c)}
      ${sh('M500 238 L538 300 L502 318 L474 276 Z', c)}
      ${sh('M296 236 L504 236 L502 268 L476 272 L468 452 L332 452 L324 272 L298 268 Z', c)}
      ${sh('M296 236 L504 236 L503 262 L297 262 Z', tint(c, -0.05))}
      ${ln('M297 262 L503 262', 0.28, '#000', 1.6)}
      ${stitch('M298 256 L502 256', 0.5, tint(c, -0.4), 1)}
      ${ln('M298 300 L262 300', 0.16, '#000', 1.2)}`,
  },
  boveda: {
    z: 2,
    draw: (c) => `
      ${sh('M338 428 L462 428 C514 510 538 612 530 704 L270 704 C262 612 286 510 338 428 Z', c)}
      ${sh('M337 428 L463 428 L466 448 L334 448 Z', tint(c, -0.15))}
      ${ln('M368 448 C350 540 330 620 320 702', 0.32, '#000', 1.6)}
      ${ln('M432 448 C450 540 470 620 480 702', 0.32, '#000', 1.6)}
      ${ln('M400 448 L400 703', 0.25, '#000', 1.4)}
      ${ln('M371 450 C353 540 334 620 325 702', 0.1, '#fff', 1.2)}
      ${ln('M272 700 C360 712 440 712 528 700', 0.2, '#000', 1.6)}`,
  },
  muro: {
    z: 3,
    draw: (c) => `
      ${sh('M306 240 L278 266 L282 514 L320 516 L332 300 Z', c)}
      ${sh('M494 240 L522 266 L518 514 L480 516 L468 300 Z', c)}
      <path d="M306 240 L278 266 L282 514 L320 516 L332 300 Z M494 240 L522 266 L518 514 L480 516 L468 300 Z" fill="url(#brick)"/>
      ${sh('M300 234 L500 234 L512 262 L500 508 L300 508 L288 262 Z', c)}
      <path d="M300 234 L500 234 L512 262 L500 488 L300 488 L288 262 Z" fill="url(#brick)"/>
      <path d="M300 486 L500 486 L500 508 L300 508 Z M282 494 L320 496 L320 516 L282 514 Z M480 496 L518 494 L518 514 L480 516 Z" fill="url(#rib)"/>
      ${ln('M300 486 L500 486', 0.25, '#000', 1.4)}
      <path d="M368 233 Q400 256 432 233 Q400 246 368 233 Z" fill="${tint(c, -0.2)}"/>`,
  },
  viga: {
    z: 4,
    draw: (c) => `
      ${sh('M326 236 L386 236 L400 372 L400 684 L318 684 Z', c)}
      ${sh('M474 236 L414 236 L400 372 L400 684 L482 684 Z', c)}
      ${sh('M314 440 L486 440 L487 468 L313 468 Z', tint(c, 0.12))}
      ${stitch('M316 446 L484 446 M316 462 L484 462', 0.28)}
      <circle cx="346" cy="454" r="4" fill="#57534C"/><circle cx="454" cy="454" r="4" fill="#57534C"/>
      ${ln('M400 372 L400 684', 0.5, '#000', 2)}
      ${ln('M342 520 L344 684 M458 520 L456 684', 0.14, '#fff', 1.2)}`,
  },
  tensor: {
    z: 5,
    draw: (c) => `
      ${sh('M366 222 C378 254 422 254 434 222 L446 232 C434 274 366 274 354 232 Z', c)}
      ${sh('M356 236 L390 244 L380 644 L346 640 Z', c)}
      ${sh('M432 236 L452 252 L356 476 L334 460 Z', tint(c, -0.04))}
      <path d="M356 236 L390 244 L380 644 L346 640 Z M432 236 L452 252 L356 476 L334 460 Z" fill="url(#loose)"/>
      ${Array.from({ length: 9 }, (_, i) => ln(`M${348 + i * 4} ${640 + i * 0.4} L${347 + i * 4} 664`, 0.5, tint(c, -0.2), 1.6)).join('')}`,
  },
};

function figure(outfit) {
  const gs = outfit.map((id) => ({ id, ...G[id] })).sort((a, b) => a.z - b.z);
  const hideHands = gs.some((g) => g.hidesHands);
  return `
  <ellipse cx="590" cy="884" rx="240" ry="16" fill="#000" opacity=".09" filter="url(#b16)"/>
  <ellipse cx="404" cy="882" rx="118" ry="13" fill="#000" opacity=".24" filter="url(#b6)"/>
  ${ln('M372 500 L370 866 M428 500 L430 866', 1, SKIN, 36)}
  ${ln('M330 246 Q314 380 306 510 M470 246 Q486 380 494 510', 1, SKIN, 28)}
  ${sh('M334 238 C360 228 440 228 466 238 L460 430 L468 500 L332 500 L340 430 Z', SKIN)}
  ${sh('M387 182 L413 182 L416 232 L384 232 Z', SKIN)}
  <ellipse cx="400" cy="146" rx="33" ry="43" fill="${SKIN}"/><ellipse cx="400" cy="146" rx="33" ry="43" fill="url(#sh)"/>
  <path d="M366 162 C362 116 382 101 400 101 C418 101 438 116 434 162 L437 193 C433 195 428 195 425 193 L425 150 C418 131 382 131 375 150 L375 193 C372 195 367 195 363 193 Z" fill="${HAIR}"/>
  ${gs.map((g) => g.draw(byId[g.id].color.hex)).join('')}
  ${hideHands ? '' : `<ellipse cx="305" cy="530" rx="12" ry="21" fill="${SKIN}"/><ellipse cx="495" cy="530" rx="12" ry="21" fill="${SKIN}"/><ellipse cx="495" cy="530" rx="12" ry="21" fill="url(#sh)"/>`}
  <ellipse cx="367" cy="875" rx="25" ry="10" fill="${SHOE}"/><ellipse cx="433" cy="875" rx="25" ry="10" fill="${SHOE}"/>`;
}

// ───────────────────────── fondo de estudio y arquitectura ─────────────────────────
function backdrop(kind, W, H, cx) {
  const fy = H * 0.885;
  let s = `<rect width="${W}" height="${H}" fill="url(#bg)"/>`;
  switch (kind) {
    case 'window': {
      let panes = '';
      const x0 = cx + 30, y0 = H * 0.07, pw = 118, ph = 190, g = 16;
      for (let r = 0; r < 2; r++)
        for (let c = 0; c < 3; c++)
          panes += `<rect x="${x0 + c * (pw + g)}" y="${y0 + r * (ph + g)}" width="${pw}" height="${ph}"/>`;
      s += `<g fill="#fff" opacity=".55" filter="url(#b6)" transform="translate(${H * 0.06} 0) skewX(-12)">${panes}</g>`;
      s += `<path d="M${cx + 80} ${fy + 4} L${cx + 420} ${fy + 4} L${cx + 500} ${H} L${cx + 120} ${H} Z" fill="#fff" opacity=".25" filter="url(#b16)"/>`;
      break;
    }
    case 'column': {
      const x = cx - 340, w = 132;
      let fl = '';
      for (let i = 1; i < 6; i++) fl += ln(`M${x + (i * w) / 6} 0 L${x + (i * w) / 6} ${fy}`, 0.1, '#000', 2);
      s += `<ellipse cx="${x + w / 2 + 90}" cy="${fy + 4}" rx="190" ry="14" fill="#000" opacity=".12" filter="url(#b16)"/>`;
      s += `<rect x="${x}" y="0" width="${w}" height="${fy + 2}" fill="url(#col)"/>${fl}`;
      s += `<rect x="${x - 10}" y="${fy - 22}" width="${w + 20}" height="24" fill="#D3CBBE"/>`;
      s += `<rect x="${x + w}" y="0" width="160" height="${fy}" fill="#000" opacity=".05" filter="url(#b40)"/>`;
      break;
    }
    case 'arch': {
      const r = 205, sy = H * 0.4;
      const d = `M${cx - r} ${fy} L${cx - r} ${sy} A${r} ${r} 0 0 1 ${cx + r} ${sy} L${cx + r} ${fy} Z`;
      s += `<path d="${d}" fill="url(#niche)"/>`;
      s += `<path d="M${cx - r} ${fy} L${cx - r} ${sy} A${r} ${r} 0 0 1 ${cx + r} ${sy} L${cx + r} ${fy}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>`;
      s += `<path d="M${cx - r + 6} ${sy} A${r - 6} ${r - 6} 0 0 1 ${cx + r - 6} ${sy} L${cx + r - 6} ${fy}" fill="none" stroke="#000" stroke-opacity=".08" stroke-width="14" filter="url(#b6)"/>`;
      break;
    }
    case 'lintel': {
      const by = H * 0.17, bw = 310, pw = 34;
      s += `<rect x="${cx - bw + 22}" y="${by + 22}" width="${bw * 2}" height="44" fill="#000" opacity=".12" filter="url(#b16)"/>`;
      s += `<rect x="${cx - bw}" y="${by}" width="${bw * 2}" height="46" fill="#3A3732"/>`;
      s += `<rect x="${cx - bw + 36}" y="${by + 46}" width="${pw}" height="${fy - by - 46}" fill="#45423C"/>`;
      s += `<rect x="${cx + bw - 36 - pw}" y="${by + 46}" width="${pw}" height="${fy - by - 46}" fill="#3A3732"/>`;
      s += `<rect x="${cx - bw}" y="${by}" width="${bw * 2}" height="3" fill="#fff" opacity=".18"/>`;
      break;
    }
    case 'stairs': {
      const x1 = Math.max(cx - 190, 120);
      const steps = 5, sw = x1 / steps, rise = 64;
      let d = `M0 ${fy}`;
      let edges = '';
      for (let i = 0; i < steps; i++) {
        const y = fy - rise * (steps - i);
        d += ` L${i * sw} ${y} L${(i + 1) * sw} ${y}`;
        edges += ln(`M${i * sw} ${y} L${(i + 1) * sw} ${y}`, 0.6, '#fff', 3);
      }
      d += ` L${x1} ${fy} Z`;
      s += `<path d="${d}" transform="translate(30 6)" fill="#000" opacity=".1" filter="url(#b16)"/>`;
      s += `<path d="${d}" fill="url(#col)"/>${edges}`;
      s += `<path d="M${x1} ${fy - 330} L${x1 + 260} ${fy - 10} L${x1 + 330} ${fy - 10} L${x1 + 60} ${fy - 360} Z" fill="#000" opacity=".05" filter="url(#b16)"/>`;
      break;
    }
    case 'wall': {
      let b = '';
      for (let y = 30, row = 0; y < fy - 10; y += 34, row++) {
        b += `M0 ${y} L${W} ${y} `;
        for (let x = row % 2 ? 0 : 60; x < W; x += 120) b += `M${x} ${y} L${x} ${y + 34} `;
      }
      s += ln(b, 0.055, '#000', 1.2);
      s += `<rect x="0" y="${fy - 8}" width="${W}" height="10" fill="#000" opacity=".06" filter="url(#b6)"/>`;
      break;
    }
    default:
      break;
  }
  return s;
}

function defs(extra = '') {
  return `<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EDE8DF"/><stop offset=".62" stop-color="#E6E0D5"/><stop offset=".86" stop-color="#DBD4C7"/><stop offset="1" stop-color="#D1C9BB"/></linearGradient>
  <radialGradient id="lt" cx=".18" cy=".08" r=".95"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".5" stop-color="#fff" stop-opacity=".07"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  <radialGradient id="vg" cx=".5" cy=".45" r=".78"><stop offset=".62" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".13"/></radialGradient>
  <linearGradient id="sh" x1="0" y1="0" x2="1" y2=".12"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".38" stop-color="#fff" stop-opacity="0"/><stop offset=".68" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient>
  <linearGradient id="col" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#F4F0E9"/><stop offset=".55" stop-color="#E2DBCF"/><stop offset="1" stop-color="#C9C1B3"/></linearGradient>
  <linearGradient id="niche" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CFC7B9"/><stop offset="1" stop-color="#C2B9AA"/></linearGradient>
  <pattern id="grid" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M16 0V16H0" fill="none" stroke="#8A8274" stroke-opacity=".28" stroke-width="1"/></pattern>
  <pattern id="brick" width="24" height="14" patternUnits="userSpaceOnUse"><path d="M0 7H24M0 14H24M12 0V7M0 7V14M24 7V14" fill="none" stroke="#000" stroke-opacity=".2" stroke-width="1.2"/></pattern>
  <pattern id="rib" width="5" height="10" patternUnits="userSpaceOnUse"><path d="M2.5 0V10" stroke="#000" stroke-opacity=".28" stroke-width="1.4"/></pattern>
  <pattern id="loose" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M0 4.5H9M4.5 0V9" stroke="#6B6253" stroke-opacity=".25" stroke-width="1.6"/></pattern>
  <filter id="b6" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter>
  <filter id="b16" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="16"/></filter>
  <filter id="b40" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="40"/></filter>
  <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>
  ${extra}
  </defs>`;
}

function finish(W, H, grain = 0.1) {
  return `<rect width="${W}" height="${H}" fill="url(#lt)"/><rect width="${W}" height="${H}" fill="url(#vg)"/><rect width="${W}" height="${H}" filter="url(#grain)" opacity="${grain}" style="mix-blend-mode:multiply"/>`;
}

function svg(W, H, body, viewBox = `0 0 ${W} ${H}`, outW = W, outH = H) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${outW}" height="${outH}">${body}</svg>`;
}

function scene({ W = 800, H = 1000, backdrop: bk = 'plain', figures = [] }) {
  const cx = figures[0] ? figures[0].tx + 400 * figures[0].s : W / 2;
  return (
    defs() +
    backdrop(bk, W, H, cx) +
    figures
      .map((f) => `<g transform="translate(${f.tx} ${f.ty}) scale(${f.s})">${figure(f.outfit)}</g>`)
      .join('') +
    finish(W, H)
  );
}

// ───────────────────────── tejido y detalles de confección ─────────────────────────
function fabricPattern(p, z) {
  const c = p.color.hex;
  const dark = '#000', light = '#fff';
  const u = (v) => +(v * z).toFixed(2);
  switch (p.fabric) {
    case 'twill':
    case 'gabardine': {
      const s = p.fabric === 'twill' ? 12 : 8;
      return `<pattern id="fx" width="${u(s)}" height="${u(s)}" patternUnits="userSpaceOnUse" patternTransform="rotate(-38)"><rect width="${u(s)}" height="${u(s)}" fill="${c}"/><path d="M0 ${u(s * 0.25)}H${u(s)}" stroke="${dark}" stroke-opacity=".17" stroke-width="${u(s * 0.28)}"/><path d="M0 ${u(s * 0.7)}H${u(s)}" stroke="${light}" stroke-opacity=".08" stroke-width="${u(s * 0.16)}"/></pattern>`;
    }
    case 'grid':
      return `<pattern id="fx" width="${u(48)}" height="${u(48)}" patternUnits="userSpaceOnUse"><rect width="${u(48)}" height="${u(48)}" fill="${c}"/><path d="M0 ${u(3)}H${u(48)}M0 ${u(9)}H${u(48)}M0 ${u(15)}H${u(48)}M0 ${u(21)}H${u(48)}M0 ${u(27)}H${u(48)}M0 ${u(33)}H${u(48)}M0 ${u(39)}H${u(48)}M0 ${u(45)}H${u(48)}" stroke="${dark}" stroke-opacity=".035" stroke-width="${u(2)}"/><path d="M${u(48)} 0V${u(48)}H0" fill="none" stroke="#8A8274" stroke-opacity=".4" stroke-width="${u(1.6)}"/></pattern>`;
    case 'knit':
      return `<pattern id="fx" width="${u(28)}" height="${u(24)}" patternUnits="userSpaceOnUse"><rect width="${u(28)}" height="${u(24)}" fill="${c}"/><path d="M0 0L${u(7)} ${u(10)}L${u(14)} 0M${u(14)} 0L${u(21)} ${u(10)}L${u(28)} 0M${u(7)} ${u(12)}L${u(14)} ${u(22)}L${u(21)} ${u(12)}M${u(-7)} ${u(12)}L0 ${u(22)}L${u(7)} ${u(12)}M${u(21)} ${u(12)}L${u(28)} ${u(22)}L${u(35)} ${u(12)}" fill="none" stroke="${dark}" stroke-opacity=".22" stroke-width="${u(3.4)}"/><path d="M0 ${u(11)}H${u(28)}" stroke="${dark}" stroke-opacity=".12" stroke-width="${u(1.6)}"/></pattern>`;
    case 'loose':
      return `<pattern id="fx" width="${u(16)}" height="${u(16)}" patternUnits="userSpaceOnUse"><rect width="${u(16)}" height="${u(16)}" fill="${tint(c, -0.25)}"/><path d="M0 ${u(8)}H${u(16)}" stroke="${c}" stroke-width="${u(6)}"/><path d="M${u(8)} 0V${u(16)}" stroke="${tint(c, 0.12)}" stroke-width="${u(5.5)}"/></pattern>`;
    case 'faille':
      return `<pattern id="fx" width="${u(6)}" height="${u(6)}" patternUnits="userSpaceOnUse"><rect width="${u(6)}" height="${u(6)}" fill="${c}"/><path d="M0 ${u(1.5)}H${u(6)}" stroke="${light}" stroke-opacity=".07" stroke-width="${u(2)}"/></pattern>`;
    default: // crepe, melton, jersey
      return `<pattern id="fx" width="${u(4)}" height="${u(4)}" patternUnits="userSpaceOnUse"><rect width="${u(4)}" height="${u(4)}" fill="${c}"/></pattern>`;
  }
}

function fabricBase(p, W, H, z, seed) {
  const noisy = ['crepe', 'melton', 'jersey', 'faille'].includes(p.fabric);
  const amt = { crepe: 0.5, melton: 0.32, jersey: 0.16, faille: 0.22 }[p.fabric] ?? 0.14;
  const freq = { crepe: 1.6, melton: 0.55, jersey: 1.1 }[p.fabric] ?? 0.9;
  const extra = `${fabricPattern(p, z)}
    <filter id="warp" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".0035" numOctaves="1" seed="${seed}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="70" xChannelSelector="R" yChannelSelector="G"/></filter>
    <filter id="tex" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="3" seed="${seed}"/><feColorMatrix type="saturate" values="0"/></filter>`;
  const f = (y, o, col, w) =>
    `<path d="M-200 ${y} C ${W * 0.25} ${y - 160}, ${W * 0.6} ${y + 170}, ${W + 200} ${y - 70}" stroke="${col}" stroke-opacity="${o}" stroke-width="${w}" fill="none" filter="url(#b40)"/>`;
  const body =
    `<rect x="-60" y="-60" width="${W + 120}" height="${H + 120}" fill="url(#fx)" filter="url(#warp)"/>` +
    (noisy || p.fabric === 'loose' ? `<rect width="${W}" height="${H}" filter="url(#tex)" opacity="${amt}" style="mix-blend-mode:multiply"/>` : '') +
    f(H * 0.22, 0.12, '#fff', 120) +
    f(H * 0.42, 0.28, '#000', 110) +
    f(H * 0.62, 0.14, '#fff', 90) +
    f(H * 0.84, 0.3, '#000', 140);
  return { extra, body };
}

function detailFeature(p, W, H) {
  const c = p.color.hex;
  const th = isLight(c) ? tint(c, -0.45) : tint(c, 0.35);
  const ds = (d, o = 0.7, w = 2.6) => ln(d, o, th, w, 'stroke-dasharray="11 8"');
  switch (p.detail) {
    case 'button':
      return `<path d="M430 -10 L820 -10 L820 1010 L470 1010 Z" fill="#000" opacity=".35" filter="url(#b16)" transform="translate(-14 0)"/>
        <path d="M430 -10 L820 -10 L820 1010 L470 1010 Z" fill="url(#fx)"/><path d="M430 -10 L820 -10 L820 1010 L470 1010 Z" fill="url(#sh)"/>
        ${ds('M468 -10 L506 1010')}
        <ellipse cx="570" cy="520" rx="88" ry="26" fill="#000" opacity=".35" filter="url(#b16)" transform="translate(16 70)"/>
        <circle cx="580" cy="500" r="74" fill="#151412"/><circle cx="580" cy="500" r="74" fill="url(#sh)"/><circle cx="580" cy="500" r="58" fill="none" stroke="#fff" stroke-opacity=".08" stroke-width="4"/>
        ${[[-16, -16], [16, -16], [-16, 16], [16, 16]].map(([x, y]) => `<circle cx="${580 + x}" cy="${500 + y}" r="7" fill="#050505"/>`).join('')}
        ${ln('M564 484 L596 516 M596 484 L564 516', 0.75, '#3A3632', 5)}`;
    case 'loop':
      return `${ln('M-10 330 L810 330', 0.35, '#000', 3)}${ds('M-10 304 L810 304')}${ds('M-10 356 L810 356')}
        <rect x="330" y="150" width="96" height="330" fill="#000" opacity=".3" filter="url(#b16)" transform="translate(12 14)"/>
        <rect x="330" y="150" width="96" height="330" fill="url(#fx)"/><rect x="330" y="150" width="96" height="330" fill="url(#sh)"/>
        ${ds('M346 168 L346 462', 0.8, 2.2)}${ds('M410 168 L410 462', 0.8, 2.2)}
        ${ln('M338 190 L418 190 M338 440 L418 440', 0.6, th, 5)}
        ${ln('M600 356 L640 1010', 0.18, '#000', 2)}${ln('M606 356 L646 1010', 0.18, '#fff', 2)}`;
    case 'placket':
      return `<rect x="330" y="-10" width="140" height="1020" fill="#000" opacity=".12" filter="url(#b16)" transform="translate(10 0)"/>
        <rect x="330" y="-10" width="140" height="1020" fill="url(#fx)"/>
        ${ds('M344 -10 L344 1010', 0.6, 2)}${ds('M456 -10 L456 1010', 0.6, 2)}
        ${[180, 500, 820].map((y) => `<circle cx="400" cy="${y + 8}" r="32" fill="#000" opacity=".2" filter="url(#b6)"/><circle cx="400" cy="${y}" r="30" fill="#F4F1EA" stroke="#B9B0A2" stroke-width="2"/><circle cx="400" cy="${y}" r="30" fill="url(#sh)"/><circle cx="391" cy="${y - 7}" r="4" fill="#A79E90"/><circle cx="409" cy="${y - 7}" r="4" fill="#A79E90"/><circle cx="391" cy="${y + 9}" r="4" fill="#A79E90"/><circle cx="409" cy="${y + 9}" r="4" fill="#A79E90"/>`).join('')}`;
    case 'pleat': {
      let s = '';
      for (let i = 0; i < 8; i++) {
        const x = -40 + i * 120;
        s += `<path d="M${x} 210 L${x + 60} 210 L${x + 30} 1010 L${x - 60} 1010 Z" fill="#000" opacity=".26" filter="url(#b16)"/>`;
        s += `<path d="M${x + 60} 210 L${x + 100} 210 L${x + 120} 1010 L${x + 50} 1010 Z" fill="#fff" opacity=".08" filter="url(#b16)"/>`;
      }
      return `${s}<rect x="-10" y="170" width="820" height="44" fill="url(#fx)"/><rect x="-10" y="170" width="820" height="44" fill="#000" opacity=".1"/>${ds('M-10 182 L810 182')}${ds('M-10 204 L810 204')}`;
    }
    case 'arc':
      return `<path d="M-60 760 Q400 260 860 760 L860 1010 L-60 1010 Z" fill="#000" opacity=".12"/>
        ${ln('M-60 760 Q400 260 860 760', 0.4, '#000', 3)}${ds('M-60 724 Q400 224 860 724')}${ds('M-60 796 Q400 296 860 796')}`;
    case 'band':
      return `<rect x="-10" y="260" width="820" height="220" fill="#000" opacity=".06"/>${ln('M-10 480 L810 480', 0.35, '#000', 3)}${ds('M-10 456 L810 456')}${ds('M-10 504 L810 504')}${ln('M-10 260 L810 260', 0.25, '#000', 2)}
        <path d="M-10 -10 L810 -10 L810 120 Q400 160 -10 120 Z" fill="${SKIN}"/><path d="M-10 -10 L810 -10 L810 120 Q400 160 -10 120 Z" fill="url(#sh)"/>${ln('M-10 122 Q400 162 810 122', 0.3, '#000', 3)}`;
    case 'vault':
      return `<rect x="-10" y="-10" width="820" height="200" fill="#000" opacity=".2"/>${ds('M-10 40 L810 40')}${ds('M-10 160 L810 160')}${ln('M-10 190 L810 190', 0.5, '#000', 3)}
        ${[-200, 120, 400, 680, 1000].map((x) => ln(`M${400 + (x - 400) * 0.35} 190 Q${x} 600 ${400 + (x - 400) * 1.5} 1010`, 0.45, '#000', 3)).join('')}`;
    case 'rib':
      return `<rect x="-10" y="600" width="820" height="420" fill="url(#ribx)"/>${ln('M-10 600 L810 600', 0.35, '#000', 4)}`;
    case 'rivet':
      return `<rect x="-10" y="380" width="820" height="260" fill="#000" opacity=".4" filter="url(#b16)" transform="translate(0 16)"/>
        <rect x="-10" y="380" width="820" height="260" fill="url(#fx)"/><rect x="-10" y="380" width="820" height="260" fill="#fff" opacity=".07"/>
        ${ds('M-10 406 L810 406')}${ds('M-10 614 L810 614')}
        ${[240, 560].map((x) => `<circle cx="${x}" cy="510" r="30" fill="#4C4842"/><circle cx="${x}" cy="510" r="30" fill="url(#sh)"/><circle cx="${x}" cy="510" r="16" fill="none" stroke="#fff" stroke-opacity=".15" stroke-width="3"/>`).join('')}`;
    case 'fringe': {
      let s = `<rect x="-10" y="640" width="820" height="380" fill="url(#bgx)"/>`;
      for (let i = 0; i < 52; i++) {
        const x = 8 + i * 15.5;
        const len = 220 + ((i * 37) % 70);
        s += ln(`M${x} 630 Q${x + ((i % 3) - 1) * 6} ${640 + len / 2} ${x + ((i % 5) - 2) * 4} ${640 + len}`, 1, tint(c, -0.12 - (i % 3) * 0.05), 7);
      }
      return s + ln('M-10 632 L810 632', 0.3, '#000', 6);
    }
    default:
      return '';
  }
}

function fabricImage(p, isDetail) {
  const W = 800, H = 1000;
  const z = isDetail ? 2.4 : 1;
  const seed = p.id.length * 7 + (isDetail ? 3 : 0);
  const { extra, body } = fabricBase(p, W, H, z, seed);
  const rib = `<pattern id="ribx" width="26" height="40" patternUnits="userSpaceOnUse"><rect width="26" height="40" fill="${p.color.hex}"/><path d="M6 0V40" stroke="#000" stroke-opacity=".3" stroke-width="7"/><path d="M17 0V40" stroke="#fff" stroke-opacity=".08" stroke-width="5"/></pattern>
    <linearGradient id="bgx" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E4DED3"/><stop offset="1" stop-color="#D3CBBE"/></linearGradient>`;
  const feat = isDetail ? detailFeature(p, W, H) : '';
  return svg(W, H, defs(extra + rib) + body + feat + finish(W, H, 0.12));
}

// ───────────────────────── salida ─────────────────────────
const files = {};
const PRODUCT_TY = 40;

for (const p of products) {
  const fig = [{ tx: 0, ty: PRODUCT_TY, s: 1, outfit: p.outfit }];
  const full = scene({ backdrop: 'plain', figures: fig });
  files[`p-${p.id}-1.svg`] = svg(800, 1000, full);
  const [x, y, w, h] = p.crop;
  files[`p-${p.id}-2.svg`] = svg(800, 1000, scene({ backdrop: p.backdrop, figures: fig }), `${x} ${y + PRODUCT_TY} ${w} ${h}`, 800, 1000);
  files[`p-${p.id}-3.svg`] = fabricImage(p, false);
  files[`p-${p.id}-4.svg`] = fabricImage(p, true);
  if (p.featured) {
    files[`p-${p.id}-w.svg`] = svg(1600, 1000, scene({ W: 1600, H: 1000, backdrop: p.backdrop, figures: [{ tx: 620, ty: 40, s: 0.96, outfit: p.outfit }] }));
  }
}

for (const l of looks) {
  files[`look-${String(l.id).padStart(2, '0')}.svg`] = svg(800, 1000, scene({ backdrop: l.backdrop, figures: [{ ...l.fig, outfit: l.outfit }] }));
}

files['hero-wide.svg'] = svg(1600, 1000, scene({ W: 1600, H: 1000, backdrop: 'arch', figures: [{ tx: 700, ty: 50, s: 0.95, outfit: ['pilar', 'arco'] }] }));
files['hero-tall.svg'] = svg(800, 1200, scene({ W: 800, H: 1200, backdrop: 'arch', figures: [{ tx: 60, ty: 300, s: 0.85, outfit: ['pilar', 'arco'] }] }));
files['teaser-wide.svg'] = svg(
  1600,
  1000,
  scene({
    W: 1600,
    H: 1000,
    backdrop: 'window',
    figures: [
      { tx: 180, ty: 60, s: 0.92, outfit: ['dintel', 'boveda'] },
      { tx: 760, ty: 60, s: 0.92, outfit: ['pilar', 'muro', 'tensor'] },
    ],
  }),
);
files['about-wide.svg'] = svg(1600, 1000, defs() + backdrop('stairs', 1600, 1000, 900) + backdrop('window', 1600, 1000, 700).replace(/<rect width="1600" height="1000" fill="url\(#bg\)"\/>/, '') + finish(1600, 1000));
files['about-column.svg'] = svg(800, 1000, defs() + backdrop('column', 800, 1000, 760) + backdrop('arch', 800, 1000, 560).replace(/<rect width="800" height="1000" fill="url\(#bg\)"\/>/, '') + finish(800, 1000));

let total = 0;
for (const [name, content] of Object.entries(files)) {
  const min = content.replace(/\n\s*/g, ' ').replace(/>\s+</g, '><');
  writeFileSync(new URL(name, OUT), min);
  total += min.length;
}
console.log(`${Object.keys(files).length} imágenes · ${(total / 1024).toFixed(1)} KB en total`);
