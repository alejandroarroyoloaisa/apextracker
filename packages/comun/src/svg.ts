import { DIBUJOS, METALES, nombreTipo, type MetalId, type TipoId } from './catalogos.ts';
import { colorFranja, faltan, porcentajeBoceto, textoSobre } from './reglas.ts';
import { retrato, TORSO, type Avatar, type Trazo } from './retrato.ts';

/**
 * El cromo y los tazos se dibujan una sola vez, como texto SVG.
 * La web lo inserta en la página y la app lo pasa a react-native-svg: el resultado es el mismo.
 */
export const ANCHO = 284;
export const ALTO = 402;

export interface DatosCromo {
  id: string; cod: string; nombre: string; apellidos: string; deporte: string; dorsal: string; color1: string; color2: string;
  foto: string | null; avatar: Avatar; tipo: { id: TipoId; evento: string; dias: number | null };
  tazos: { titulo: string; anio: number; metal: MetalId; dibujo: string }[];
}
export interface Fuentes { titulo: string; fuerte: string; media: string }
export const FUENTES_WEB: Fuentes = { titulo: `font-family="Lilita One"`, fuerte: `font-family="Rubik Variable" font-weight="800"`, media: `font-family="Rubik Variable" font-weight="600"` };
export interface Opciones { fuentes?: Fuentes; etiqueta?: string; esquina?: boolean; foto?: (ruta: string) => string }

/** Todo texto escrito por una persona pasa por aquí antes de entrar en el SVG. */
export const escapar = (t: unknown) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const color = (c: string, porDefecto = '#1C1C28') => (/^#[0-9a-f]{6}$/i.test(c) ? c : porDefecto);

const FONDOS = ['#FFC21A', '#5CC4F5', '#FF8FB8', '#8EDB5A', '#FF9A3D'];
const ARCO = ['#FF9BD2', '#FFE08A', '#9CF5C4', '#8AD8FF', '#C2A4FF', '#FF9BD2'];
const DORADO = ['#B97A0A', '#FFE68A', '#D89A1C', '#FFF3B8', '#C98A12', '#FFDF70'];
const METAL: Record<string, string[]> = {
  oro: ['#FFF6C9', '#E9A50F', '#FFE58A', '#C07C06', '#FFD75E'], plata: ['#FFFFFF', '#A9B1C1', '#F4F6FB', '#8A93A8', '#DDE1EB'],
  bronce: ['#FFE0C2', '#B9672E', '#F0B083', '#8E4A1C', '#DD9560'], acero: ['#C7D0E0', '#56617A', '#A3AEC4', '#3F495F', '#7E8AA3'],
};
const degradado = (id: string, cs: string[]) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">${cs.map((c, i) => `<stop offset="${+(i / (cs.length - 1)).toFixed(3)}" stop-color="${c}"/>`).join('')}</linearGradient>`;

const trazos = (l: Trazo[]) => l.map((c) => `<path d="${c.d}" fill="${c.f}" stroke="${c.s}" stroke-width="${c.w}" opacity="${c.o}"/>`).join('');
/** El mismo retrato en línea azul, como un boceto a lápiz. */
const boceto = (l: Trazo[]) => l.filter((c) => !['sombra', 'brillo'].includes(c.n)).map((c) => {
  const f = c.f === 'none' ? 'none' : c.n === 'tinta' ? '#2456C7' : '#F7FAFF';
  return `<path d="${c.d}" fill="${f}" stroke="#2456C7" stroke-width="${c.f === 'none' ? Math.min(c.w, 2.4) : 1.5}" opacity="${c.n === 'pielS' ? 0.5 : 1}"/>`;
}).join('');

export function retratoSvg(a: Avatar, c1: string, c2: string, uid: string, modo: 'color' | 'boceto' = 'color') {
  const r = retrato(a, color(c1), color(c2, '#FFFFFF')), p = modo === 'color' ? trazos : boceto;
  return `<g fill-rule="evenodd" stroke-linecap="round" stroke-linejoin="round">${p(r.det)}<g clip-path="url(#${uid}-tor)">${p(r.kit)}</g>${p(r.cara)}</g>`;
}
const torso = (a: Avatar, uid: string) => `<clipPath id="${uid}-tor"><path d="${TORSO[a.cuerpo] ?? TORSO.a}"/></clipPath>`;

const rayos = (tinte: string, opacidad: number, cy: number) => {
  let d = '';
  for (let g = 0; g < 360; g += 18) {
    const p = (x: number) => `${(131 + 460 * Math.sin((x * Math.PI) / 180)).toFixed(1)} ${(cy - 460 * Math.cos((x * Math.PI) / 180)).toFixed(1)}`;
    d += `M131 ${cy}L${p(g)}L${p(g + 9)}Z`;
  }
  return `<rect width="262" height="314" fill="${tinte}"/><path d="${d}" fill="#FFFFFF" fill-opacity="${opacidad}"/>`;
};
const cuadricula = (w: number, h: number) => {
  let d = '';
  for (let x = 14; x < w; x += 14) d += `M${x} 0V${h}`;
  for (let y = 14; y < h; y += 14) d += `M0 ${y}H${w}`;
  return `<rect width="${w}" height="${h}" fill="#F7FAFF"/><path d="${d}" stroke="#2456C7" stroke-opacity=".22" stroke-width="1" fill="none"/>`;
};
const listas = (() => {
  let d = '';
  for (let x = -402; x < 284; x += 31) d += `M${x} 402L${x + 402} 0H${x + 417.5}L${x + 15.5} 402Z`;
  return `<rect width="284" height="402" fill="#FFFFFF"/><path d="${d}" fill="#1C9BF0"/>`;
})();

/** Silueta: rectángulo redondeado o, si busca equipo, con las tiras de abajo y una ya arrancada. */
const SILUETA = 'M12 0H272A12 12 0 0 1 284 12V390A12 12 0 0 1 272 402H12A12 12 0 0 1 0 390V12A12 12 0 0 1 12 0Z';
const TIRAS = (() => {
  const w = ANCHO / 6;
  let d = 'M12 0H272A12 12 0 0 1 284 12V344H0V12A12 12 0 0 1 12 0Z';
  for (let i = 0; i < 6; i++) d += i === 3 ? `M${i * w + 1.5} 343H${(i + 1) * w - 1.5}V346L${(i + 0.65) * w} 350L${(i + 0.35) * w} 345L${i * w + 1.5} 349Z` : `M${(i * w + (i ? 1.5 : 0)).toFixed(1)} 343H${((i + 1) * w - (i < 5 ? 1.5 : 0)).toFixed(1)}V402H${(i * w + (i ? 1.5 : 0)).toFixed(1)}Z`;
  return d;
})();

const ajusta = (texto: string, ancho: number, maximo: number, factor = 0.54) => Math.min(maximo, ancho / Math.max(1, texto.length * factor));

const hashFondo = (cod: string) => FONDOS[(parseInt(cod.replace(/\D/g, '') || '0', 10) + FONDOS.length - 1) % FONDOS.length]!;

export function cromoSvg(c: DatosCromo, op: Opciones = {}) {
  const F = op.fuentes ?? FUENTES_WEB, t = c.tipo.id, uid = 'c' + c.id.replace(/[^a-z0-9]/gi, '').slice(0, 12) + t;
  const c1 = color(c.color1), c2 = color(c.color2, '#FFFFFF'), franja = colorFranja(c1, c2);
  const eq = t === 'equipo', pct = porcentajeBoceto(c.tipo.dias), hc = eq ? 256 : 314, yNombre = eq ? 275 : 331, yDorsal = eq ? 272 : 328;
  const placa = t === 'prep' ? '#2456C7' : t === 'oro' ? '#14141E' : franja;
  const tinta = t === 'prep' ? '#FFFFFF' : t === 'oro' ? '#FFD95A' : textoSobre(franja);
  const etiqueta = op.etiqueta ?? (t === 'temp' ? c.cod : t === 'prep' ? faltan(c.tipo.dias) : nombreTipo(t));
  const fondoEtiqueta = { temp: '#14141E', equipo: '#14141E', marca: '#0B5FA5', prep: '#2456C7', comp: '#E0261C', oro: '#14141E' }[t];
  const fondoLinea = { prep: '#2456C7', comp: '#E0261C', oro: '#14141E' }[t as string];

  const marco = { temp: '<rect width="284" height="402" fill="#FFFFFF"/>', equipo: '<rect width="284" height="402" fill="#C9F23C"/>', marca: listas, prep: cuadricula(284, 402), comp: `<rect width="284" height="402" fill="url(#${uid}-arco)"/>`, oro: `<rect width="284" height="402" fill="url(#${uid}-dor)"/>` }[t];
  const campo = { temp: rayos(hashFondo(c.cod), 0.34, 220), equipo: rayos('#8CCB0E', 0.3, 180), marca: '<rect width="262" height="314" fill="#D3EDFF"/>', prep: cuadricula(262, 314), comp: rayos('#2A1470', 0.16, 0), oro: rayos('#F0AE1B', 0.42, 188) }[t];

  const foto = c.foto ? escapar((op.foto ?? ((r) => r))(c.foto)) : null;
  const imagen = foto && `<image href="${foto}" x="0" y="0" width="262" height="${hc}" preserveAspectRatio="xMidYMid slice"/>`;
  const dibujo = (modo: 'color' | 'boceto') => `<g transform="translate(3 -6) scale(1.28)">${retratoSvg(c.avatar, c1, c2, uid, modo)}</g>`;
  const corte = Math.round(hc * (1 - pct / 100));
  let figura = imagen ?? dibujo('color');
  if (t === 'prep') {
    const velo = foto
      ? `${imagen}<g clip-path="url(#${uid}-sup)"><rect width="262" height="314" fill="#EAF1FF" fill-opacity=".86"/><g opacity=".9">${cuadricula(262, 314).replace(/<rect[^>]*>/, '')}</g></g>`
      : `${dibujo('boceto')}<g clip-path="url(#${uid}-inf)">${dibujo('color')}</g>`;
    figura = `${velo}<path d="M0 ${corte}H262" stroke="#E0261C" stroke-width="2.5" stroke-dasharray="8 6"/>`;
  }
  const anchoEtiqueta = Math.min(236, etiqueta.length * 8.3 + 25), nombre = `${c.nombre.slice(0, 1)}. ${c.apellidos}`;
  const evento = c.tipo.evento.length > 21 ? c.tipo.evento.slice(0, 20) + '…' : c.tipo.evento, anchoEvento = Math.min(186, evento.length * 8.6 + 26);
  const dep = c.deporte.length > 21 ? c.deporte.slice(0, 20) + '…' : c.deporte;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ANCHO} ${ALTO}" width="100%" height="100%"><defs>`
    + `<clipPath id="${uid}-sil"><path d="${eq ? TIRAS : SILUETA}"/></clipPath><clipPath id="${uid}-ven"><path d="M7 0H255A7 7 0 0 1 262 7V${hc - 7}A7 7 0 0 1 255 ${hc}H7A7 7 0 0 1 0 ${hc - 7}V7A7 7 0 0 1 7 0Z"/></clipPath>`
    + `<clipPath id="${uid}-inf"><rect x="0" y="${corte}" width="262" height="${hc - corte}"/></clipPath><clipPath id="${uid}-sup"><rect x="0" y="0" width="262" height="${corte}"/></clipPath>${torso(c.avatar, uid)}`
    + (t === 'comp' ? degradado(uid + '-arco', ARCO) : '') + (t === 'oro' ? degradado(uid + '-dor', DORADO) : '') + `</defs>`
    + `<g clip-path="url(#${uid}-sil)">${marco}<g transform="translate(11 11)"><g clip-path="url(#${uid}-ven)">${campo}${figura}`
    + (t === 'marca' ? `<rect x="73" y="212" width="116" height="52" rx="6" fill="#FFFFFF" stroke="#0B5FA5" stroke-width="2.5" stroke-dasharray="7 5"/><text x="131" y="234" text-anchor="middle" font-size="16" fill="#0B5FA5" ${F.fuerte}>Tu marca</text><text x="131" y="252" text-anchor="middle" font-size="16" fill="#0B5FA5" ${F.fuerte}>aquí</text>` : '')
    + `</g></g>`
    + `<rect x="19" y="19" width="${anchoEtiqueta.toFixed(1)}" height="30" rx="15" fill="${fondoEtiqueta}"/><text x="${(19 + anchoEtiqueta / 2).toFixed(1)}" y="39.5" text-anchor="middle" font-size="15" fill="${t === 'oro' ? '#FFD95A' : '#FFFFFF'}" ${F.fuerte}>${escapar(etiqueta)}</text>`
    + (fondoLinea && evento ? `<path d="M11 294H${(11 + anchoEvento - 8).toFixed(1)}A8 8 0 0 1 ${(11 + anchoEvento).toFixed(1)} 302V326H11Z" fill="${fondoLinea}"/><text x="23" y="315.500" font-size="${ajusta(evento, 164, 16, 0.55).toFixed(1)}" fill="#FFFFFF" ${F.media}>${escapar(evento)}</text>` : '')
    + `<rect x="11" y="${yNombre}" width="262" height="60" rx="7" fill="${placa}"/><text x="23" y="${yNombre + 28}" font-size="${ajusta(nombre, 172, 25).toFixed(1)}" fill="${tinta}" ${F.titulo}>${escapar(nombre)}</text><text x="23" y="${yNombre + 48}" font-size="15" fill="${tinta}" ${F.media}>${escapar(dep)}</text>`
    + `<circle cx="244" cy="${yDorsal}" r="33.500" fill="${c1}" stroke="#FFFFFF" stroke-width="5"/><text x="244" y="${yDorsal + (c.dorsal.length > 2 ? 9 : 11)}" text-anchor="middle" font-size="${c.dorsal.length > 2 ? 25 : 32}" fill="${c2}" ${F.titulo}>${escapar(c.dorsal)}</text>`
    + (eq ? `<path d="M0 344.500H284" stroke="#14141E" stroke-width="2" stroke-dasharray="7 5"/>` + [0, 1, 2, 4, 5].map((i) => { const x = ((i + 0.5) * ANCHO) / 6 + 5; return `<text transform="translate(${x.toFixed(1)} 374) rotate(-90)" text-anchor="middle" font-size="15" fill="#14141E" ${F.fuerte}>Ficha</text>`; }).join('') : '')
    + `<path d="M34 0H92L-20 210V102Z" fill="#FFFFFF" fill-opacity=".2"/><path d="M108 0H124L-20 270V240Z" fill="#FFFFFF" fill-opacity=".14"/>`
    + (op.esquina && !eq ? `<path d="M284 372V402H254Z" fill="#8F93A3" fill-opacity=".55"/><path d="M284 372H262A8 8 0 0 0 254 380V402Z" fill="#F4F5F9"/>` : '')
    + `</g>`
    + (t === 'oro' ? `<g transform="translate(184 14) scale(.27)">${tazoInterior(c.tazos[0] ?? { titulo: 'Campeonato', anio: new Date().getFullYear(), metal: 'oro', dibujo: 'copa' }, '#14141E', '#FFD95A', uid + 'z', F)}</g>` : '')
    + `</svg>`;
}

const ENGRANAJE = (() => {
  const n = 8, R = 157, c = 159, w = 0.085, P = (a: number, r: number) => `${(c + r * Math.cos(a)).toFixed(1)} ${(c + r * Math.sin(a)).toFixed(1)}`;
  let d = '';
  for (let i = 0; i <= n; i++) {
    const a = (2 * Math.PI * i) / n - Math.PI / 2;
    d += (i ? `A${R} ${R} 0 0 1 ` : 'M') + P(a - w, R);
    if (i < n) d += `L${P(a - w * 0.62, R - 17)}L${P(a + w * 0.62, R - 17)}L${P(a + w, R)}`;
  }
  return d + 'Z';
})();
export interface DatosTazo { titulo: string; anio: number; metal: MetalId; dibujo: string }

function tazoInterior(l: DatosTazo, fondo: string, tinta: string, uid: string, F: Fuentes) {
  const dib = DIBUJOS.find((d) => d.id === l.dibujo) ?? DIBUJOS[0], titulo = l.titulo.slice(0, 20);
  const cuerpo = Math.min(27, 306 / Math.max(1, titulo.length * 0.58));
  return `<defs>${degradado(uid + '-m', METAL[l.metal] ?? METAL.oro!)}<path id="${uid}-s" d="M55.500 159A103.500 103.500 0 0 1 262.500 159"/><path id="${uid}-i" d="M37 159A122 122 0 0 0 281 159"/></defs>`
    + `<path d="${ENGRANAJE}" fill="url(#${uid}-m)"/><circle cx="159" cy="159" r="134" fill="#14141E"/><circle cx="159" cy="159" r="129" fill="${fondo}"/><circle cx="159" cy="159" r="93" fill="#FFFFFF"/><circle cx="159" cy="159" r="87" fill="url(#${uid}-m)"/>`
    + `<g transform="translate(96 96) scale(1.26)" stroke="#14141E" stroke-linecap="round" stroke-linejoin="round" fill="none">${dib.d2 ? `<path d="${dib.d2}" stroke-width="13"/>` : ''}<path d="${dib.d1}" fill="#FFFFFF" stroke-width="6"/>${dib.d2 ? `<path d="${dib.d2}" stroke-width="5"/>` : ''}</g>`
    + `<text fill="${tinta}" font-size="${cuerpo.toFixed(1)}" text-anchor="middle" ${F.titulo}><textPath href="#${uid}-s" startOffset="50%">${escapar(titulo)}</textPath></text>`
    + `<text fill="${tinta}" font-size="27" text-anchor="middle" ${F.titulo}><textPath href="#${uid}-i" startOffset="50%">${escapar(l.anio)}</textPath></text>`
    + `<path d="M52 118A115 115 0 0 1 118 52L134 82A82 82 0 0 0 82 134Z" fill="#FFFFFF" fill-opacity=".28"/>`;
}
export function tazoSvg(l: DatosTazo & { id?: string }, color1: string, color2: string, op: Opciones = {}) {
  const fondo = colorFranja(color(color1), color(color2, '#FFFFFF')), uid = 't' + (l.id ?? 'nuevo').replace(/[^a-z0-9]/gi, '').slice(0, 14);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 318 318" width="100%" height="100%">${tazoInterior(l, fondo, textoSobre(fondo), uid, op.fuentes ?? FUENTES_WEB)}</svg>`;
}
export const colorMetal = (m: MetalId) => METALES.find((x) => x.id === m)!.color;

/** Escena de la cabecera del perfil: el retrato sobre el fondo de su tipo de cromo. */
export function cabeceraSvg(c: DatosCromo, op: Opciones = {}) {
  const t = c.tipo.id, uid = 'h' + c.id.replace(/[^a-z0-9]/gi, '').slice(0, 12), c1 = color(c.color1), c2 = color(c.color2, '#FFFFFF');
  const F = op.fuentes ?? FUENTES_WEB, corte = Math.round(300 * (1 - porcentajeBoceto(c.tipo.dias) / 100));
  const fondo = t === 'prep' ? cuadricula(390, 300) : t === 'marca' ? '<rect width="390" height="300" fill="#D3EDFF"/>' : `<g transform="scale(1.489 1)">${rayos({ temp: hashFondo(c.cod), equipo: '#8CCB0E', comp: '#2A1470', oro: '#F0AE1B' }[t as 'temp']!, t === 'comp' ? 0.16 : 0.32, t === 'comp' ? 0 : 200)}</g>`;
  const dib = (m: 'color' | 'boceto') => `<g transform="translate(152 4) scale(1.26)">${retratoSvg(c.avatar, c1, c2, uid, m)}</g>`;
  const foto = c.foto && `<image href="${escapar((op.foto ?? ((r) => r))(c.foto))}" width="390" height="300" preserveAspectRatio="xMidYMid slice"/>`;
  const figura = foto ? foto : t === 'prep' ? `${dib('boceto')}<g clip-path="url(#${uid}-inf)">${dib('color')}</g><path d="M0 ${corte}H390" stroke="#E0261C" stroke-width="3" stroke-dasharray="9 6"/>` : dib('color');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 300" width="100%" height="100%" preserveAspectRatio="xMidYMid slice"><defs>${torso(c.avatar, uid)}<clipPath id="${uid}-inf"><rect y="${corte}" width="390" height="${300 - corte}"/></clipPath><clipPath id="${uid}-todo"><rect width="390" height="300"/></clipPath></defs><g clip-path="url(#${uid}-todo)">${fondo}${figura}`
    + `<circle cx="59" cy="61" r="40.500" fill="${c1}" stroke="#FFFFFF" stroke-width="5"/><text x="59" y="${c.dorsal.length > 2 ? 72 : 75}" text-anchor="middle" font-size="${c.dorsal.length > 2 ? 31 : 40}" fill="${c2}" ${F.titulo}>${escapar(c.dorsal)}</text></g></svg>`;
}
