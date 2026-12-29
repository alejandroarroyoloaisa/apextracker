import { memo, useMemo } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { parse, Path, SvgAst } from 'react-native-svg';
import { ALTO, ANCHO, cabeceraSvg, cromoSvg, tazoSvg, type DatosCromo, type DatosTazo, type Opciones } from '@apextracker/comun';
import { api } from './servicios';
import { FUENTES } from './tema';

const descodifica = (t: string) => t.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
interface Nodo { children?: (Nodo | string)[]; props?: Record<string, unknown> }
/** react-native-svg no descodifica las entidades XML: se hace sobre el árbol, donde el texto ya no puede romper nada. */
function repasa(n: Nodo) {
  n.children = n.children?.map((h) => (typeof h === 'string' ? descodifica(h) : (repasa(h), h)));
  if (typeof n.props?.href === 'string') n.props.href = descodifica(n.props.href);
}
const Dibujo = memo(function Dibujo({ xml, w, h }: { xml: string; w: number; h: number }) {
  const arbol = useMemo(() => parse(xml, ((r: Nodo) => { repasa(r); return r; }) as never), [xml]);
  return <SvgAst ast={arbol} override={{ width: w, height: h }} />;
});
const op: Opciones = { fuentes: FUENTES, foto: api.archivo };
export function Cromo({ c, w, gris, etiqueta, esquina, style }: { c: DatosCromo & { pausa?: boolean }; w: number; gris?: boolean; etiqueta?: string; esquina?: boolean; style?: StyleProp<ViewStyle> }) {
  const xml = useMemo(() => cromoSvg(c, { ...op, etiqueta, esquina }), [c, etiqueta, esquina]);
  return <View style={[{ width: w, height: (w * ALTO) / ANCHO }, (gris || c.pausa) && { opacity: 0.6, filter: [{ grayscale: 1 }] }, style]} accessible={false} importantForAccessibility="no-hide-descendants"><Dibujo xml={xml} w={w} h={(w * ALTO) / ANCHO} /></View>;
}
export function Tazo({ l, c1, c2, w }: { l: DatosTazo & { id?: string }; c1: string; c2: string; w: number }) {
  const xml = useMemo(() => tazoSvg(l, c1, c2, op), [l, c1, c2]);
  return <View style={{ width: w, height: w }}><Dibujo xml={xml} w={w} h={w} /></View>;
}
export function Escena({ c, w }: { c: DatosCromo; w: number }) { const xml = useMemo(() => cabeceraSvg(c, op), [c]); return <Dibujo xml={xml} w={w} h={300} />; }

const TRAZOS = {
  atras: 'M15 18l-6-6 6-6', sigue: 'M9 6l6 6-6 6', equis: 'M6 6l12 12M18 6L6 18', lupa: 'M4 11a7 7 0 1 0 14 0a7 7 0 1 0-14 0M20 20l-4-4', ok: 'M5 12l5 5 9-10', mas: 'M12 5v14M5 12h14', deshacer: 'M8 5L4 9l4 4M4 9h10a6 6 0 0 1 0 12h-3',
  filtro: 'M4 7h16M7 12h10M10 17h4', enviar: 'M12 15V4M8 8l4-4 4 4M5 13v7h14v-7', mazo: 'M8 4h11v14H8zM8 7H5v14h11v-3', album: 'M5 4h14v16H5zM9 4v16M12 9h4', persona: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-5 4-7 8-7s7 2 8 7', papelera: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', ficha: 'M5 4h14v16H5zM9 9h6M9 13h6', play: 'M8 5l11 7-11 7z',
} as const;
export type NombreIcono = keyof typeof TRAZOS;
export const Icono = ({ n, t = 22, c = '#14141E' }: { n: NombreIcono; t?: number; c?: string }) => <Svg width={t} height={t} viewBox="0 0 24 24"><Path d={TRAZOS[n]} fill={n === 'play' ? c : 'none'} stroke={c} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" /></Svg>;
