/** Retratos dibujados: capas de trazos en un lienzo de 200x250, con la luz desde la izquierda. */
export type Corte = 'coleta' | 'corto' | 'afro' | 'melena' | 'mono' | 'lado' | 'rapado' | 'bob' | 'rizos' | 'trenza' | 'hiyab' | 'gorro' | 'casco' | 'melé';
export interface Avatar { piel: 'a' | 'b' | 'c' | 'd'; pelo: string; corte: Corte; cuerpo: 'a' | 'b'; dib: string; cuello: string; tela?: string; barba?: string; boca?: string; ceja?: string; gafas?: boolean; cinta?: string }
export interface Trazo { n: string; d: string; f: string; s: string; w: number; o: number }
export const AVATAR_INICIAL: Avatar = { piel: 'b', pelo: '#3A2018', corte: 'corto', cuerpo: 'b', dib: 'liso', cuello: 'redondo' };
export const PIELES = [['a', 'Clara'], ['b', 'Media'], ['c', 'Morena'], ['d', 'Oscura']] as const;
export const CORTES: readonly (readonly [Corte, string])[] = [['corto', 'Corto'], ['rapado', 'Rapado'], ['lado', 'De lado'], ['coleta', 'Coleta'], ['mono', 'Moño'], ['bob', 'Bob'], ['melena', 'Melena'], ['trenza', 'Trenza'], ['rizos', 'Rizos'], ['afro', 'Afro'], ['hiyab', 'Hiyab'], ['gorro', 'Gorro'], ['casco', 'Casco']];
export const PELOS = ['#17131C', '#3A2018', '#8A5A2C', '#B5401C', '#D9A441', '#B9B9C2'] as const;

const CARA = 'M66 78C66 50 80 38 100 38C120 38 134 50 134 78L133 99C130 115 116 131 100 131C84 131 70 115 67 99Z';
const CARA_S = 'M104 38C122 39 134 52 134 78L133 99C130 115 116 131 101 131C103 126 105 123 102 119L105 115L102 111L104 107L110 104C110 98 105 93 105 84L108 76C106 62 104 50 104 38Z';
export const TORSO: Record<'a' | 'b', string> = { a: 'M81 140C70 150 42 152 28 165C15 178 9 208 6 252L194 252C191 208 185 178 172 165C158 152 130 150 119 140C112 154 88 154 81 140Z', b: 'M83 140C74 150 52 153 40 165C29 177 24 208 21 252L179 252C176 208 171 177 160 165C148 153 126 150 117 140C111 153 89 153 83 140Z' };
const PELO: Record<string, { det: string; del: string; luz: string }> = {
  coleta: { det: 'M118 40C150 36 164 62 158 96C155 116 160 126 168 134C148 136 138 118 141 96C143 74 134 60 118 56Z', del: 'M64 86C58 50 74 30 101 30C128 30 142 50 136 86C133 74 128 64 118 58C104 62 84 60 78 56C70 64 67 74 64 86Z', luz: 'M72 56C78 42 90 36 102 36C92 42 84 48 78 56Z' },
  corto: { det: '', del: 'M65 84C60 74 60 56 70 44C82 30 116 28 128 42C140 52 140 72 135 84L131 70C130 62 126 58 120 56C104 60 88 58 80 54C72 58 70 64 69 72Z', luz: 'M72 52C80 40 94 36 106 37C96 42 88 46 82 52Z' },
  afro: { det: 'M100 12C140 10 164 38 158 72C160 96 146 112 134 108L66 108C54 112 40 96 42 72C36 38 60 10 100 12Z', del: 'M66 82C62 62 72 48 84 50C92 44 108 44 116 50C128 48 138 62 134 82C140 60 134 36 100 34C66 36 60 60 66 82Z', luz: 'M54 58C58 34 78 22 98 22C80 32 68 42 62 60Z' },
  melena: { det: 'M100 28C136 28 146 56 144 90C143 116 148 134 156 146C138 152 122 146 118 136L82 136C78 146 62 152 44 146C52 134 57 116 56 90C54 56 64 28 100 28Z', del: 'M65 92C60 60 72 34 104 33C130 34 140 56 135 92C132 72 120 62 92 50C84 62 70 70 65 92Z', luz: 'M72 62C76 46 88 38 100 38C90 46 82 54 78 64Z' },
  mono: { det: 'M100 4C116 4 124 14 122 26C120 34 110 38 100 38C90 38 80 34 78 26C76 14 84 4 100 4Z', del: 'M65 84C60 50 76 31 100 31C124 31 140 50 135 84C133 68 124 56 100 54C76 56 67 68 65 84Z', luz: 'M74 54C80 42 90 37 100 37C90 43 84 48 80 56Z' },
  lado: { det: '', del: 'M65 82C56 60 64 36 88 30C116 22 142 38 137 62C138 70 137 76 135 82C134 70 130 62 124 58C104 62 92 54 86 46C82 58 70 62 65 82Z', luz: 'M74 50C82 38 98 33 112 35C100 40 92 42 86 46C80 52 76 54 74 50Z' },
  rapado: { det: '', del: 'M66 78C64 50 78 37 100 37C122 37 136 50 134 78C132 64 126 56 116 54C106 52 94 52 84 54C74 56 68 64 66 78Z', luz: '' },
  bob: { det: 'M100 28C140 28 148 58 146 92C146 108 142 116 136 120L64 120C58 116 54 108 54 92C52 58 60 28 100 28Z', del: 'M62 100C58 70 62 40 100 34C138 40 142 70 138 100C137 84 134 74 130 68L70 68C66 74 63 84 62 100Z', luz: 'M68 60C74 46 86 40 98 40C88 46 80 52 76 62Z' },
  rizos: { det: 'M70 34C84 18 118 18 132 34C150 42 154 64 146 78C150 92 142 104 134 102L66 102C58 104 50 92 54 78C46 64 52 42 70 34Z', del: 'M64 84C58 72 62 62 70 60C68 50 80 46 86 52C92 44 104 44 108 52C116 46 128 50 128 60C138 62 142 74 136 84C142 60 132 34 100 34C68 34 58 60 64 84Z', luz: 'M62 54C66 40 78 30 92 28C82 36 74 44 72 54Z' },
  trenza: { det: 'M66 60C52 76 54 104 52 124C50 146 56 168 60 184C68 176 72 160 70 144C68 126 72 104 76 90Z', del: 'M64 86C58 50 74 30 100 30C128 30 142 50 136 86C132 68 122 56 100 50C78 56 68 68 64 86Z', luz: 'M72 58C78 44 88 37 98 36C90 44 84 50 80 58Z' }
};
export const mezcla = (a: string, b: string, t: number) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
export const PIEL: Record<string, [string, string]> = { a: ['#F2C6A0', '#D99A72'], b: ['#DDA273', '#B87848'], c: ['#A86B42', '#7E4A2A'], d: ['#6E4128', '#4B2917'] };
export function retrato(r: Avatar, c1: string, c2: string) {
  const [pl, ps] = PIEL[r.piel]!, h = r.pelo, H = PELO[r.corte] ?? null, k2 = mezcla(c1, '#0A0A14', .28), blanco = '#FFFFFF', tinta = '#1A1420', tela = r.tela ?? c1;
  const det: Trazo[] = [], kit: Trazo[] = [], cara: Trazo[] = [];
  const L = (g: Trazo[], n: string, d: string, f?: string, s?: string | 0, w?: number, o?: number) => d && g.push({ n, d, f: f || 'none', s: s || 'none', w: w || 0, o: o ?? 1 });
  if (H) { L(det, 'pelo', H.det, h); }
  if (r.corte === 'hiyab') L(det, 'tela', 'M100 26C142 26 150 60 146 96C146 122 154 142 146 156L54 156C46 142 54 122 54 96C50 60 58 26 100 26Z', tela);
  L(det, 'pielS', 'M81 108L81 146C86 158 114 158 119 146L119 108Z', ps);
  const T = TORSO[r.cuerpo];
  /* equipación */
  L(kit, 'kit', T, c1);
  const p = r.dib;
  if (p === 'rayas') [40, 72, 104, 136, 168].forEach((x) => L(kit, 'kit2', 'M' + (x - 8) + ' 130h16v124h-16Z', c2));
  if (p === 'aros') [162, 194, 226].forEach((y) => L(kit, 'kit2', 'M0 ' + y + 'C60 ' + (y + 8) + ' 140 ' + (y + 8) + ' 200 ' + y + 'v16C140 ' + (y + 24) + ' 60 ' + (y + 24) + ' 0 ' + (y + 16) + 'Z', c2));
  if (p === 'mitad') L(kit, 'kit2', 'M100 130H200V254H100Z', c2);
  if (p === 'banda') L(kit, 'kit2', 'M30 150L62 146L172 254L128 254Z', c2);
  if (p === 'hombros') { L(kit, 'kit2', 'M0 130H200V178C170 160 130 176 100 184C70 176 30 160 0 178Z', c2); }
  if (p === 'pecho') L(kit, 'kit2', 'M0 188H200V212H0Z', c2);
  if (p === 'tirantes') { L(kit, 'piel', 'M0 130H72C70 168 58 184 44 200L40 254H0Z', pl); L(kit, 'pielS', 'M200 130H128C130 168 142 184 156 200L160 254H200Z', ps); L(kit, 'kit2', 'M72 138C70 168 58 184 44 200L40 254', 'none', c2, 5); L(kit, 'kit2', 'M128 138C130 168 142 184 156 200L160 254', 'none', c2, 5); }
  if (p === 'judogi') { L(kit, 'kitS', 'M74 140L112 254H200V130Z', mezcla(c1, '#0A0A14', .1)); L(kit, 'kitS', 'M126 138L74 254', 'none', mezcla(c1, '#0A0A14', .2), 20); L(kit, 'kit2', 'M126 138L74 254', 'none', c2, 14); L(kit, 'kit2', 'M74 138L118 236', 'none', c2, 14); }
  if (p === 'peto') { L(kit, 'kitS', 'M100 150V254', 'none', mezcla(c1, '#0A0A14', .22), 3); L(kit, 'kit2', 'M0 176L70 160V184L0 204Z', c2); }
  if (p === 'brillo') { L(kit, 'kit2', 'M160 140C120 176 90 200 40 214L30 254H70C110 230 150 200 180 160Z', c2); ([[70, 186], [92, 226], [128, 214], [146, 236], [108, 172]] as const).forEach(([x, y]) => L(kit, 'blanco', 'M' + x + ' ' + (y - 6) + 'l2 4 4 2-4 2-2 4-2-4-4-2 4-2Z', blanco)); }
  /* sombra de tela y brazo */
  L(kit, 'sombra', 'M112 150C140 176 132 214 140 254H200V130H118Z', tinta, 0, 0, .16);
  if (p !== 'tirantes') { L(kit, 'sombra', 'M46 200C42 218 42 236 42 254', 'none', tinta, 3, .22); L(kit, 'sombra', 'M154 200C158 218 158 236 158 254', 'none', tinta, 3, .3); }
  /* cuello */
  const cu = r.cuello;
  if (cu === 'v') { L(kit, 'piel', 'M81 138L100 174L119 138Z', ps); L(kit, 'cuello', 'M80 140L100 174L120 140', 'none', c2, 6); }
  else if (cu === 'polo') { L(kit, 'piel', 'M86 138L100 168L114 138Z', ps); L(kit, 'cuello', 'M80 134L64 152L88 170L100 158L112 170L136 152L120 134L100 156Z', c2 === c1 ? k2 : c2); }
  else if (cu === 'alto') { L(kit, 'cuello', 'M79 126C88 138 112 138 121 126L122 150C112 160 88 160 78 150Z', c2); L(kit, 'sombra', 'M104 135L121 126L122 150C116 156 110 157 104 157Z', tinta, 0, 0, .2); }
  else if (cu === 'redondo') L(kit, 'cuello', 'M80 141C88 156 112 156 120 141', 'none', c2, 6);
  else if (cu === 'bano') { L(kit, 'piel', 'M0 130H200V166C170 158 146 166 136 178C122 196 78 196 64 178C54 166 30 158 0 166Z', pl); L(kit, 'pielS', 'M112 140H200V166C170 158 146 166 136 178C128 188 120 192 108 192Z', ps); L(kit, 'kit', 'M58 140L64 182M142 140L136 182', 'none', c1, 11); }
  /* cabeza */
  L(cara, 'pielS', 'M82 122C90 138 110 138 118 122L118 134C110 146 92 144 82 130Z', mezcla(ps, tinta, .22));
  if (r.corte !== 'hiyab' && r.corte !== 'gorro' && r.corte !== 'casco') { L(cara, 'piel', 'M66 80C58 76 56 90 62 99C64 102 67 102 68 100Z', pl); L(cara, 'pielS', 'M134 80C142 76 144 90 138 99C136 102 133 102 132 100Z', ps); }
  L(cara, 'piel', CARA, pl); L(cara, 'pielS', CARA_S, ps);
  if (r.barba) { L(cara, 'pelo', r.barba === 'bigote' ? 'M84 110C90 103 98 104 100 106C102 104 110 103 116 110C110 112 104 111 100 110C96 111 90 112 84 110Z' : 'M66 90C70 106 78 104 86 105C94 100 106 100 114 105C122 104 130 106 134 90L133 101C130 118 116 134 100 134C84 134 70 118 67 101ZM88 113C94 119 106 119 112 113C106 110 94 110 88 113Z', h); }
  const by = r.gafas ? 0 : 78;
  if (by) { L(cara, 'pelo', 'M76 80C80 75 88 75 93 79', 'none', r.ceja || h, 4); L(cara, 'pelo', 'M107 79C112 75 120 75 124 80', 'none', r.ceja || h, 4); L(cara, 'blanco', 'M77 89C81 84 89 84 93 90C88 94 81 94 77 89Z', blanco); L(cara, 'blanco', 'M107 90C111 84 119 84 123 89C119 94 112 94 107 90Z', blanco, 0, 0, .9); L(cara, 'tinta', 'M81.5 88.5a4 4 0 1 0 8 0a4 4 0 1 0-8 0', tinta); L(cara, 'tinta', 'M110.500 88.5a4 4 0 1 0 8 0a4 4 0 1 0-8 0', tinta); L(cara, 'tinta', 'M76 88C81 82 89 82 94 89M106 89C111 82 119 82 124 88', 'none', tinta, 2.2); }
  L(cara, 'pielS', 'M96 104C98 107 102 107 104 105', 'none', mezcla(ps, tinta, .3), 2);
  L(cara, 'boca', r.boca === 'risa' ? 'M87 112C95 115 105 115 113 112C110 122 90 122 87 112Z' : 'M89 115C96 119 105 119 111 114', r.boca === 'risa' ? blanco : 'none', mezcla(ps, '#5A1420', .5), 2.4);
  if (H) { L(cara, 'pelo', H.del, h); L(cara, 'brillo', H.luz, mezcla(h, blanco, .3)); }
  if (r.corte === 'hiyab') { L(cara, 'tela', 'M100 30C142 30 142 74 137 104C132 126 116 142 100 142C84 142 68 126 63 104C58 74 58 30 100 30ZM100 50C76 50 70 70 71 92C73 112 86 127 100 127C114 127 127 112 129 92C130 70 124 50 100 50Z', tela); L(cara, 'brillo', 'M68 72C70 52 82 42 96 40C82 48 74 58 72 74Z', mezcla(tela, blanco, .25)); }
  if (r.corte === 'gorro') { L(cara, 'tela', 'M63 82C58 48 76 28 100 28C124 28 142 48 137 82C126 70 74 70 63 82Z', tela); L(cara, 'brillo', 'M72 62C76 44 88 36 100 35C90 42 82 50 80 62Z', mezcla(tela, blanco, .35)); L(cara, 'tinta', 'M63 66C80 54 120 54 137 66', 'none', tinta, 4); L(cara, 'cristal', 'M74 56C82 50 94 50 97 56C97 66 78 68 74 62ZM103 56C106 50 118 50 126 56C122 68 103 66 103 56Z', '#3FD0E8', tinta, 3); }
  if (r.corte === 'casco') { L(cara, 'tela', 'M58 74C54 40 74 20 104 20C134 20 146 44 142 74C126 62 74 62 58 74Z', tela); L(cara, 'tinta', 'M74 54C76 40 84 30 92 28M96 52C97 40 100 32 104 27M118 53C120 42 122 34 124 31', 'none', tinta, 7); L(cara, 'tinta', 'M64 72C68 100 76 122 84 128M136 72C132 100 124 122 116 128', 'none', tinta, 3); }
  if (r.corte === 'melé') { L(cara, 'tela', 'M60 100C54 50 70 28 100 28C130 28 146 50 140 100L128 104C130 84 128 66 120 60C106 56 94 56 80 60C72 66 70 84 72 104Z', tela); L(cara, 'tinta', 'M100 30V56M78 36L84 58M122 36L116 58', 'none', tinta, 2.5, .6); }
  if (r.gafas) { L(cara, 'cristal', 'M68 80C80 74 94 76 100 82C106 76 120 74 132 80C132 96 122 102 112 98C104 95 102 88 100 88C98 88 96 95 88 98C78 102 68 96 68 80Z', '#17324D', tinta, 2); L(cara, 'brillo', 'M75 82L86 80L79 94C75 92 74 87 75 82Z', '#8FE3F5', 'none', 0, .85); }
  if (r.cinta) L(cara, 'cinta', 'M65 70C80 60 120 60 135 70L135 59C120 49 80 49 65 59Z', r.cinta);
  return { det, kit, cara };
}
