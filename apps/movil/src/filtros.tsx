import { useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COMUNIDADES, cuentaFiltros, DEPORTES, DISPONIBILIDAD, SIN_FILTROS, TIPOS, type Filtros } from '@apextracker/comun';
import { useApp } from '@apextracker/comun/react';
import { Boton, e, Enlace, Lista, Opcion, Texto, Titulo } from './piezas';
import { C } from './tema';

const cambia = <V,>(l: V[], v: V) => (l.includes(v) ? l.filter((x) => x !== v) : [...l, v]);
const EDADES = [['99', 'Cualquiera'], ['20', 'Hasta 20 años'], ['23', 'Hasta 23 años'], ['26', 'Hasta 26 años'], ['30', 'Hasta 30 años'], ['35', 'Hasta 35 años']] as const;
export function BotonFiltros() {
  const { filtros, ponFiltros } = useApp(), [abre, ponAbre] = useState(false), [f, pon] = useState<Filtros>(filtros), n = cuentaFiltros(filtros);
  return <><Boton color="amarillo" icono="filtro" style={{ minHeight: 48 }} onPress={() => { pon(filtros); ponAbre(true); }}>{n ? `Filtros · ${n}` : 'Filtros'}</Boton>
    <Modal visible={abre} transparent animationType="slide" onRequestClose={() => ponAbre(false)}><Pressable accessibilityLabel="Cerrar los filtros" style={{ flex: 1, backgroundColor: 'rgba(10,10,20,.6)' }} onPress={() => ponAbre(false)} /><View style={{ maxHeight: '84%', backgroundColor: C.blanco }}><SafeAreaView edges={['bottom']} style={{ flexShrink: 1, padding: 18, gap: 12 }}>
      <View style={e.entre}><Titulo t={27}>Filtros</Titulo><Enlace onPress={() => pon(SIN_FILTROS)}>Quitar todos</Enlace></View>
      <ScrollView contentContainerStyle={{ gap: 10 }}><Texto f="fuerte">Tipo de cromo</Texto><View style={e.lineas}>{TIPOS.map((t) => <Opcion key={t.id} sel={f.tipos.includes(t.id)} onPress={() => pon({ ...f, tipos: cambia(f.tipos, t.id) })}>{t.nombre}</Opcion>)}</View>
        <Texto f="fuerte">Disponibilidad</Texto><View style={e.lineas}>{DISPONIBILIDAD.map((d) => <Opcion key={d.id} sel={f.disponibilidad.includes(d.id)} onPress={() => pon({ ...f, disponibilidad: cambia(f.disponibilidad, d.id) })}>{d.nombre}</Opcion>)}</View>
        <View style={[e.fila, { gap: 12 }]}><Lista style={e.crece} t="Edad" valor={String(f.edadMax)} pon={(v) => pon({ ...f, edadMax: Number(v) })} op={EDADES} /><Lista style={e.crece} t="Comunidad" valor={f.comunidad} pon={(comunidad) => pon({ ...f, comunidad })} op={COMUNIDADES} vacio="Todas" /></View>
        <Texto f="fuerte">Deporte</Texto><View style={e.lineas}>{DEPORTES.map((d) => <Opcion key={d} sel={f.deportes.includes(d)} onPress={() => pon({ ...f, deportes: cambia(f.deportes, d) })}>{d}</Opcion>)}</View></ScrollView>
      <Boton onPress={() => { ponFiltros(f); ponAbre(false); }}>Aplicar filtros</Boton></SafeAreaView></View></Modal></>;
}
