import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { Alert, Platform } from 'react-native';
import { crearApi } from '@apextracker/comun';
import type { Almacen } from '@apextracker/comun/react';

const ordenador = Constants.expoConfig?.hostUri?.split(':')[0];
const servidor = process.env.EXPO_PUBLIC_API_URL ?? `http://${ordenador ?? (Platform.OS === 'android' ? '10.0.2.2' : 'localhost')}:4000`;
export const api = crearApi(servidor.replace(/\/$/, '') + '/api', 'movil');

// Un alojamiento gratuito se duerme sin visitas y tarda cerca de un minuto en volver: se le avisa nada más abrir la app.
if (process.env.EXPO_PUBLIC_API_URL) fetch(api.base + '/salud').catch(() => null);

const CLAVE = 'apex_sesion', enWeb = Platform.OS === 'web';
/** El token se guarda en el llavero de iOS o en el Keystore de Android. En la vista previa web no hay llavero. */
export const almacen: Almacen = {
  lee: async () => (enWeb ? localStorage.getItem(CLAVE) : SecureStore.getItemAsync(CLAVE).catch(() => null)),
  guarda: async (t) => {
    if (enWeb) return t ? localStorage.setItem(CLAVE, t) : localStorage.removeItem(CLAVE);
    await (t ? SecureStore.setItemAsync(CLAVE, t) : SecureStore.deleteItemAsync(CLAVE));
  },
};
export function confirma(titulo: string, texto: string, boton: string, f: () => void) {
  if (enWeb) { if (window.confirm(`${titulo}\n${texto}`)) f(); return; }
  Alert.alert(titulo, texto, [{ text: 'Cancelar', style: 'cancel' }, { text: boton, style: 'destructive', onPress: f }]);
}
