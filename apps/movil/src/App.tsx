import { LilitaOne_400Regular } from '@expo-google-fonts/lilita-one';
import { Rubik_400Regular, Rubik_600SemiBold, Rubik_700Bold, Rubik_800ExtraBold, useFonts } from '@expo-google-fonts/rubik';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ProveedorApp, useApp } from '@apextracker/comun/react';
import { Bienvenida, Entrar, Recuperar, Registro } from './pantallas/acceso';
import { Album, Compartir, Descartados, Envio, Recibidos } from './pantallas/coleccion';
import { Cuenta, Datos } from './pantallas/cuenta';
import { Alta, MiCromo, MisLogros, MiTipo, NuevoLogro } from './pantallas/deportista';
import { Buscar, Descubrir } from './pantallas/descubrir';
import { Contacto, Perfil } from './pantallas/perfil';
import type { Rutas } from './rutas';
import { almacen, api } from './servicios';
import { Icono, type NombreIcono } from './svg';
import { C, F } from './tema';

const Pila = createNativeStackNavigator<Rutas>(), Tab = createBottomTabNavigator<Rutas>();
const tema = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: C.rojo } };
const enlaces = { prefixes: ['apextracker://'], config: { screens: { Perfil: 'd/:id', Envio: 'c/:id' } } };

function Pestanas() {
  const { usuario } = useApp(), { bottom } = useSafeAreaInsets(), icono = (n: NombreIcono) => ({ tabBarIcon: () => <Icono n={n} /> });
  return <Tab.Navigator screenOptions={{ headerShown: false, tabBarHideOnKeyboard: true, tabBarActiveTintColor: C.tinta, tabBarInactiveTintColor: C.tinta, tabBarActiveBackgroundColor: C.amarillo, tabBarStyle: { height: 70 + bottom, paddingTop: 6, paddingHorizontal: 8, borderTopWidth: 0, backgroundColor: C.blanco }, tabBarItemStyle: { borderRadius: 14, height: 58, overflow: 'hidden', paddingVertical: 4 }, tabBarLabelStyle: { fontFamily: F.fuerte, fontSize: 12.5 } }}>
    <Tab.Screen name="Descubrir" component={Descubrir} options={icono('mazo')} /><Tab.Screen name="Album" component={Album} options={{ ...icono('album'), title: `Álbum · ${usuario?.album ?? 0}` }} /><Tab.Screen name="Buscar" component={Buscar} options={icono('lupa')} /><Tab.Screen name="Cuenta" component={Cuenta} options={{ ...icono('persona'), tabBarBadge: usuario?.recibidos || undefined, tabBarBadgeStyle: { backgroundColor: C.rojo2, color: C.blanco } }} />
  </Tab.Navigator>;
}
function Navegacion() {
  const { listo, usuario } = useApp();
  if (!listo) return <View style={{ flex: 1, backgroundColor: C.rojo }} />;
  return <NavigationContainer theme={tema} linking={enlaces} documentTitle={{ enabled: false }}><Pila.Navigator screenOptions={{ headerShown: false }}>
    {usuario ? <>
      <Pila.Screen name="Pestanas" component={Pestanas} /><Pila.Screen name="Compartir" component={Compartir} /><Pila.Screen name="Recibidos" component={Recibidos} /><Pila.Screen name="Descartados" component={Descartados} /><Pila.Screen name="Datos" component={Datos} />
      <Pila.Screen name="Alta" component={Alta} /><Pila.Screen name="MiCromo" component={MiCromo} /><Pila.Screen name="MiTipo" component={MiTipo} /><Pila.Screen name="MisLogros" component={MisLogros} /><Pila.Screen name="NuevoLogro" component={NuevoLogro} />
    </> : <><Pila.Screen name="Bienvenida" component={Bienvenida} /><Pila.Screen name="Entrar" component={Entrar} /><Pila.Screen name="Registro" component={Registro} /><Pila.Screen name="Recuperar" component={Recuperar} /><Pila.Screen name="Buscador" component={Buscar} /></>}
    <Pila.Screen name="Perfil" component={Perfil} getId={({ params }) => params.id} /><Pila.Screen name="Contacto" component={Contacto} /><Pila.Screen name="Envio" component={Envio} />
  </Pila.Navigator></NavigationContainer>;
}
export function App() {
  const [letras, fallo] = useFonts({ LilitaOne_400Regular, Rubik_400Regular, Rubik_600SemiBold, Rubik_700Bold, Rubik_800ExtraBold });
  if (!letras && !fallo) return <View style={{ flex: 1, backgroundColor: C.rojo }} />;
  return <SafeAreaProvider><StatusBar style="light" /><ProveedorApp api={api} almacen={almacen}><Navegacion /></ProveedorApp></SafeAreaProvider>;
}
