import { useFocusEffect, useNavigation, type NavigationProp } from '@react-navigation/native';
import { useCallback, useRef } from 'react';
import type { MotivoId } from '@apextracker/comun';

export type Rutas = {
  Pestanas: undefined; Bienvenida: undefined; Entrar: undefined; Registro: undefined; Recuperar: undefined; Buscador: undefined;
  Descubrir: undefined; Album: undefined; Buscar: undefined; Cuenta: undefined;
  Perfil: { id: string }; Contacto: { id: string; motivo?: MotivoId }; Compartir: { ids?: string[] } | undefined; Recibidos: undefined; Envio: { id: string }; Descartados: undefined; Datos: undefined;
  Alta: undefined; MiCromo: undefined; MiTipo: undefined; MisLogros: undefined; NuevoLogro: undefined;
};
export const useIr = () => useNavigation<NavigationProp<Rutas>>();
/** Vuelve a pedir los datos al regresar a la pantalla; la primera vez ya los pide useDatos. */
export function useAlVolver(f: () => unknown) {
  const primera = useRef(true), ref = useRef(f); ref.current = f;
  useFocusEffect(useCallback(() => { if (primera.current) primera.current = false; else void ref.current(); }, []));
}
