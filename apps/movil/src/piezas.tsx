import { useNavigation } from '@react-navigation/native';
import { useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, ActivityIndicator, Animated, FlatList, KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type PressableProps, type StyleProp, type TextInputProps, type TextProps, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colorMetal, COLORES, type DatosTazo } from '@apextracker/comun';
import { Icono, Tazo, type NombreIcono } from './svg';
import { C, F } from './tema';

export const e = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: 10 }, entre: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }, crece: { flex: 1, minWidth: 0 }, lineas: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  hoja: { flexGrow: 1, backgroundColor: C.blanco, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 16, paddingTop: 20, gap: 14 },
  campo: { minHeight: 50, borderWidth: 2, borderColor: C.tinta, borderRadius: 12, backgroundColor: C.blanco, paddingHorizontal: 12, fontFamily: F.media, fontSize: 16, color: C.tinta },
  linea: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 66, paddingVertical: 9, borderBottomWidth: 1.5, borderBottomColor: C.linea },
});
type T = TextProps & { c?: string; t?: number };
export const Titulo = ({ c = C.tinta, t = 24, style, ...p }: T) => <Text accessibilityRole="header" {...p} style={[{ fontFamily: F.titulo, fontSize: t, lineHeight: t * 1.12, color: c }, style]} />;
export const Texto = ({ c = C.tinta, t = 16, f = 'normal', style, ...p }: T & { f?: keyof typeof F }) => <Text {...p} style={[{ fontFamily: F[f], fontSize: t, lineHeight: t * 1.38, color: c }, style]} />;

export function Boton({ children, color = 'tinta', icono, style, disabled, ...p }: { children: string; color?: 'tinta' | 'amarillo' | 'blanco' | 'rojo'; icono?: NombreIcono; style?: StyleProp<ViewStyle> } & Omit<PressableProps, 'style' | 'children'>) {
  const [fondo, tinta] = { tinta: [C.tinta, C.blanco], amarillo: [C.amarillo, C.tinta], blanco: [C.blanco, C.tinta], rojo: [C.rojo2, C.blanco] }[color] as [string, string];
  return <Pressable accessibilityRole="button" disabled={disabled} {...p} style={({ pressed }) => [{ minHeight: 52, borderRadius: 14, paddingHorizontal: 14, backgroundColor: fondo, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 }, color === 'blanco' && { borderWidth: 2, borderColor: C.linea }, style]}>{icono && <Icono n={icono} c={tinta} />}<Texto f="fuerte" c={tinta} numberOfLines={1} style={{ flexShrink: 1 }}>{children}</Texto></Pressable>;
}
export const Cuadro = ({ n, etiqueta, fondo = C.amarillo, c = C.tinta, alto = 48, disabled, sel, ...p }: { n: NombreIcono; etiqueta: string; fondo?: string; c?: string; alto?: number; sel?: boolean } & Omit<PressableProps, 'style' | 'children'>) => <Pressable accessibilityRole="button" accessibilityLabel={etiqueta} accessibilityState={{ selected: sel, disabled: !!disabled }} disabled={disabled} {...p} style={({ pressed }) => ({ width: 48, height: alto, borderRadius: 14, backgroundColor: fondo, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.4 : pressed ? 0.8 : 1 })}><Icono n={n} c={c} /></Pressable>;
export const Enlace = ({ children, onPress, c = C.tinta }: { children: string; onPress: () => void; c?: string }) => <Pressable accessibilityRole="button" onPress={onPress} style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' }}><Texto f="fuerte" c={c} style={{ textDecorationLine: 'underline' }}>{children}</Texto></Pressable>;
export const Opcion = ({ sel, onPress, children, etiqueta, style }: { sel: boolean; onPress: () => void; children: ReactNode; etiqueta?: string; style?: StyleProp<ViewStyle> }) => <Pressable accessibilityRole="button" accessibilityLabel={etiqueta} accessibilityState={{ selected: sel }} onPress={onPress} style={[{ minHeight: 44, borderRadius: 12, paddingHorizontal: 13, backgroundColor: sel ? C.tinta : C.suave, alignItems: 'center', justifyContent: 'center' }, style]}>{typeof children === 'string' ? <Texto f="media" c={sel ? C.blanco : C.tinta}>{children}</Texto> : children}</Pressable>;

export function Cab({ t, der, sin }: { t: string; der?: ReactNode; sin?: boolean }) {
  const nav = useNavigation();
  return <View style={[e.fila, { paddingHorizontal: 16, paddingVertical: 11, gap: 14 }]}>{!sin && nav.canGoBack() && <Cuadro n="atras" etiqueta="Volver" onPress={() => nav.goBack()} />}<Titulo t={sin ? 30 : 25} c={C.blanco} style={e.crece} numberOfLines={1}>{t}</Titulo>{der}</View>;
}
/** Pantalla con cabecera, contenido desplazable y, si hace falta, una barra fija abajo. */
export function Pantalla({ t, der, sin, pie, children, arriba, hoja = true, conPestanas }: { t?: string; der?: ReactNode; sin?: boolean; pie?: ReactNode; children: ReactNode; arriba?: ReactNode; hoja?: boolean; conPestanas?: boolean }) {
  return <SafeAreaView edges={conPestanas ? ['top'] : ['top', 'bottom']} style={{ flex: 1, backgroundColor: C.rojo }}>{t !== undefined && <Cab t={t} der={der} sin={sin} />}{arriba}<KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={hoja ? e.hoja : { flexGrow: 1 }}>{children}</ScrollView>{pie && <View style={[e.fila, { backgroundColor: C.blanco, padding: 12, paddingHorizontal: 16 }]}>{pie}</View>}</KeyboardAvoidingView></SafeAreaView>;
}
export function Campo({ t, nota, style, ...p }: { t: string; nota?: string } & TextInputProps) {
  return <View style={[{ gap: 6 }, style as ViewStyle]}><Texto f="fuerte">{t}</Texto><TextInput accessibilityLabel={t} placeholderTextColor="#666C80" {...p} style={[e.campo, p.multiline && { minHeight: 112, paddingTop: 12, textAlignVertical: 'top' }]} />{nota && <Texto t={14}>{nota}</Texto>}</View>;
}
/** Fecha escrita como DD/MM/AAAA; hacia fuera, siempre AAAA-MM-DD. */
export function CampoFecha({ t, valor, pon, nota, style }: { t: string; valor: string; pon: (v: string) => void; nota?: string; style?: StyleProp<ViewStyle> }) {
  const [txt, ponTxt] = useState(valor ? valor.split('-').reverse().join('/') : '');
  const cambia = (v: string) => { const d = v.replace(/\D/g, '').slice(0, 8), m = [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('/'); ponTxt(m); const iso = `${d.slice(4)}-${d.slice(2, 4)}-${d.slice(0, 2)}`, f = new Date(iso + 'T00:00:00Z'); pon(d.length === 8 && !Number.isNaN(+f) && f.toISOString().startsWith(iso) ? iso : ''); };
  return <Campo t={t} nota={txt.length === 10 && !valor ? 'Esa fecha no existe.' : nota} placeholder="DD/MM/AAAA" keyboardType="number-pad" maxLength={10} value={txt} onChangeText={cambia} style={style as never} />;
}
export function Lista({ t, valor, pon, op, vacio, style }: { t: string; valor: string; pon: (v: string) => void; op: readonly (string | readonly [string, string])[]; vacio?: string; style?: StyleProp<ViewStyle> }) {
  const [abre, ponAbre] = useState(false), l = op.map((o) => (typeof o === 'string' ? ([o, o] as const) : o)), todos = vacio === undefined ? l : [['', vacio] as const, ...l], nombre = todos.find(([v]) => v === valor)?.[1] ?? '';
  return <View style={[{ gap: 6 }, style]}><Texto f="fuerte">{t}</Texto><Pressable accessibilityRole="button" accessibilityLabel={`${t}: ${nombre}`} onPress={() => ponAbre(true)} style={[e.campo, e.entre]}><Texto f="media" numberOfLines={1} style={e.crece}>{nombre}</Texto><View style={{ transform: [{ rotate: '90deg' }] }}><Icono n="sigue" t={18} /></View></Pressable>
    <Modal visible={abre} transparent animationType="slide" onRequestClose={() => ponAbre(false)}><Pressable accessibilityLabel="Cerrar" style={{ flex: 1, backgroundColor: 'rgba(10,10,20,.6)' }} onPress={() => ponAbre(false)} /><View style={{ maxHeight: '65%', backgroundColor: C.blanco, padding: 16 }}><Titulo style={{ marginBottom: 8 }}>{t}</Titulo><FlatList data={todos} keyExtractor={([v]) => v} initialNumToRender={50} renderItem={({ item: [v, n] }) => <Pressable accessibilityRole="button" accessibilityState={{ selected: v === valor }} onPress={() => { pon(v); ponAbre(false); }} style={[e.entre, { minHeight: 50, borderBottomWidth: 1, borderColor: C.linea }]}><Texto f={v === valor ? 'fuerte' : 'normal'}>{n}</Texto>{v === valor && <Icono n="ok" />}</Pressable>} /></View></Modal></View>;
}
export const Error = ({ children }: { children?: string }) => (children ? <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ backgroundColor: '#FFE3E0', borderRadius: 12, padding: 12 }}><Texto f="media" c="#8E100B">{children}</Texto></View> : null);
export const Bien = ({ children }: { children?: string }) => (children ? <Texto f="fuerte" accessibilityLiveRegion="polite">{children}</Texto> : null);
export const Cargando = ({ c = C.tinta }: { c?: string }) => <View style={{ padding: 40, alignItems: 'center', gap: 10 }}><ActivityIndicator color={c} /><Texto c={c}>Cargando…</Texto></View>;
export const Vacio = ({ t, children }: { t: string; children: ReactNode }) => <View style={{ gap: 14, paddingVertical: 20 }}><Titulo t={29}>{t}</Titulo>{children}</View>;
export const Fallo = ({ error, otra }: { error: string; otra: () => void }) => <Vacio t="No se ha podido cargar"><Texto>{error}</Texto><Boton onPress={otra}>Reintentar</Boton></Vacio>;
export const Fila = ({ t, d, onPress, n, ultima }: { t: string; d: string; onPress: () => void; n?: number; ultima?: boolean }) => <Pressable accessibilityRole="button" onPress={onPress} style={[e.linea, ultima && { borderBottomWidth: 0 }]}><View style={e.crece}><Texto f="fuerte" t={17}>{t}</Texto><Texto numberOfLines={1}>{d}</Texto></View>{!!n && <View style={{ backgroundColor: C.rojo2, borderRadius: 12, paddingHorizontal: 9 }}><Texto f="fuerte" t={14} c={C.blanco}>{String(n)}</Texto></View>}<Icono n="sigue" /></Pressable>;
export const Colores = ({ c1, pon }: { c1: string; pon: (c1: string, c2: string) => void }) => <View style={{ flexDirection: 'row', gap: 7 }}>{COLORES.map((c) => <Pressable key={c.c1} accessibilityRole="button" accessibilityLabel={c.nombre} accessibilityState={{ selected: c1 === c.c1 }} onPress={() => pon(c.c1, c.c2)} style={{ flex: 1, height: 46, borderRadius: 12, borderWidth: 2, borderColor: C.tinta, backgroundColor: c.c1, alignItems: 'center', justifyContent: 'center' }}>{c1 === c.c1 && <Icono n="ok" c={c.c2} />}</Pressable>)}</View>;
export const Barra = ({ p }: { p: number }) => <View style={{ height: 10, borderRadius: 5, backgroundColor: '#DCE1EF', overflow: 'hidden' }}><View style={{ height: 10, width: `${p}%`, backgroundColor: C.azul }} /></View>;
/** Tazo que se da la vuelta para leer el detalle. */
export function TazoGira({ l, c1, c2, w }: { l: DatosTazo & { id: string; detalle: string }; c1: string; c2: string; w: number }) {
  const [v, pon] = useState(false), a = useRef(new Animated.Value(0)).current;
  const gira = async () => { pon(!v); const quieto = await AccessibilityInfo.isReduceMotionEnabled().catch(() => false); Animated.timing(a, { toValue: v ? 0 : 1, duration: quieto ? 0 : 420, useNativeDriver: true }).start(); }, cara = (de: string, hasta: string) => ({ backfaceVisibility: 'hidden' as const, transform: [{ perspective: 700 }, { rotateY: a.interpolate({ inputRange: [0, 1], outputRange: [de, hasta] }) }] });
  return <Pressable accessibilityRole="button" accessibilityState={{ selected: v }} accessibilityLabel={`${l.titulo}, ${l.anio}${v && l.detalle ? '. ' + l.detalle : ''}`} onPress={gira} style={{ width: w, gap: 6, alignItems: 'center' }}><View style={{ width: w, height: w }}><Animated.View style={cara('0deg', '180deg')}><Tazo l={l} c1={c1} c2={c2} w={w} /></Animated.View><Animated.View style={[{ position: 'absolute', inset: 0, borderRadius: w / 2, borderWidth: 7, borderColor: colorMetal(l.metal), backgroundColor: C.blanco, alignItems: 'center', justifyContent: 'center', padding: 6 }, cara('180deg', '360deg')]}><Texto f="media" t={12.5} style={{ textAlign: 'center' }}>{l.detalle || String(l.anio)}</Texto></Animated.View></View><Texto f="fuerte" t={14} c={C.blanco} style={{ textAlign: 'center', lineHeight: 17 }}>{l.titulo}</Texto></Pressable>;
}
export const nombreDe = (c: { nombre: string; apellidos: string }) => `${c.nombre} ${c.apellidos}`;
