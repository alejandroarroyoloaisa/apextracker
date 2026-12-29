import { useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ClaveNueva, primerError, Registro as ERegistro, SIN_FILTROS } from '@apextracker/comun';
import { useAccion, useApp, useDatos } from '@apextracker/comun/react';
import { Boton, Campo, e, Enlace, Error, Pantalla, Texto, Titulo } from '../piezas';
import { useIr } from '../rutas';
import { Cromo } from '../svg';
import { C } from '../tema';

export function Bienvenida() {
  const { api } = useApp(), ir = useIr(), d = useDatos(() => api.buscar(SIN_FILTROS, '', 'apellido'), [api]), l = d.datos?.elementos ?? [], m = ['equipo', 'oro', 'prep'].map((t) => l.find((c) => c.tipo.id === t)).filter((c) => !!c);
  return <SafeAreaView style={{ flex: 1, backgroundColor: C.rojo, padding: 20, justifyContent: 'space-between' }}><Titulo c={C.blanco} t={28}>ApexTracker</Titulo><View style={{ flexDirection: 'row', justifyContent: 'center', height: 250 }}>{m.map((c, i) => <Cromo key={c.id} c={c} w={158} style={{ marginHorizontal: -26, transform: [{ rotate: `${(i - 1) * 9}deg` }, { translateY: i === 1 ? 0 : 16 }] }} />)}</View><View style={{ gap: 12 }}><Titulo c={C.blanco} t={39}>Los mejores deportistas caben en un álbum</Titulo><Texto c={C.blanco} t={17}>Abre el sobre, colecciona a quien te guste y sigue su temporada.</Texto><Boton onPress={() => ir.navigate('Registro')}>Empezar mi álbum</Boton><Boton color="amarillo" onPress={() => ir.navigate('Entrar')}>Ya tengo cuenta</Boton><Enlace c={C.blanco} onPress={() => ir.navigate('Buscador')}>Buscar sin cuenta</Enlace></View></SafeAreaView>;
}
export function Entrar() {
  const { entrar } = useApp(), ir = useIr(), a = useAccion(), [c, pon] = useState({ correo: '', clave: '' }), va = () => (c.correo && c.clave ? void a.hacer(() => entrar(c)) : a.ponError('Escribe tu correo y tu contraseña.'));
  return <Pantalla t="Entrar"><Campo t="Correo" keyboardType="email-address" autoCapitalize="none" autoComplete="email" value={c.correo} onChangeText={(correo) => pon({ ...c, correo })} /><Campo t="Contraseña" secureTextEntry autoCapitalize="none" autoComplete="current-password" value={c.clave} onChangeText={(clave) => pon({ ...c, clave })} onSubmitEditing={va} /><Error>{a.error}</Error><Boton disabled={a.ocupado} onPress={va}>Entrar</Boton><Enlace onPress={() => ir.navigate('Recuperar')}>He olvidado la contraseña</Enlace><Enlace onPress={() => ir.navigate('Registro')}>Crear una cuenta</Enlace></Pantalla>;
}
export function Registro() {
  const { registrar } = useApp(), a = useAccion(), [c, pon] = useState({ nombre: '', apellidos: '', usuario: '', correo: '', clave: '' }), p = (k: keyof typeof c) => ({ value: c[k], onChangeText: (v: string) => pon({ ...c, [k]: v }) }), va = () => { const x = primerError(ERegistro, c); if (x) a.ponError(x); else void a.hacer(() => registrar(c)); };
  return <Pantalla t="Crear cuenta"><Texto>Todas las cuentas empiezan igual: con un álbum vacío. Si compites, después podrás activar tu faceta de deportista.</Texto><View style={[e.fila, { gap: 12 }]}><Campo t="Nombre" autoComplete="given-name" style={e.crece as never} {...p('nombre')} /><Campo t="Apellidos" autoComplete="family-name" style={e.crece as never} {...p('apellidos')} /></View><Campo t="Usuario" autoCapitalize="none" autoCorrect={false} placeholder="@usuario" nota="Lo usarán para enviarte álbumes." {...p('usuario')} /><Campo t="Correo" keyboardType="email-address" autoCapitalize="none" autoComplete="email" {...p('correo')} /><Campo t="Contraseña" secureTextEntry autoCapitalize="none" autoComplete="new-password" nota="Al menos 8 caracteres." {...p('clave')} /><Error>{a.error}</Error><Boton disabled={a.ocupado} onPress={va}>Crear cuenta</Boton></Pantalla>;
}
export function Recuperar() {
  const { api } = useApp(), ir = useIr(), a = useAccion(), [paso, ponPaso] = useState(0), [c, pon] = useState({ correo: '', codigo: '', clave: '' });
  const cambia = () => { const x = primerError(ClaveNueva, c); if (x) a.ponError(x); else void a.hacer(async () => { await api.claveNueva(c); ponPaso(2); }); };
  return <Pantalla t="Cambiar la contraseña">{paso === 0 ? <><Texto>Te enviaremos un código de 6 cifras.</Texto><Campo t="Correo" keyboardType="email-address" autoCapitalize="none" value={c.correo} onChangeText={(correo) => pon({ ...c, correo })} /><Error>{a.error}</Error><Boton disabled={a.ocupado} onPress={() => a.hacer(async () => { await api.pideCodigo(c.correo); ponPaso(1); })}>Enviar código</Boton></> : paso === 1 ? <><Texto>Si {c.correo} tiene cuenta, ya le ha llegado un código. Caduca en 15 minutos.</Texto><Campo t="Código" keyboardType="number-pad" autoComplete="one-time-code" maxLength={6} value={c.codigo} onChangeText={(codigo) => pon({ ...c, codigo })} /><Campo t="Contraseña nueva" secureTextEntry autoCapitalize="none" value={c.clave} onChangeText={(clave) => pon({ ...c, clave })} /><Error>{a.error}</Error><Boton disabled={a.ocupado} onPress={cambia}>Cambiar contraseña</Boton></> : <><Titulo>Contraseña cambiada</Titulo><Texto>Hemos cerrado la sesión en todos tus dispositivos.</Texto><Boton onPress={() => ir.navigate('Entrar')}>Entrar</Boton></>}</Pantalla>;
}
