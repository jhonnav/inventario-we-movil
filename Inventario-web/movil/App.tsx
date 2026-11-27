import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  SafeAreaProvider,
  SafeAreaView,
} from 'react-native-safe-area-context';
import {
  ErrorApi,
  productoApi,
  type NuevoProducto,
  type Producto,
} from './src/producto-api';

const CATEGORIAS = [
  'Electrónica',
  'Oficina',
  'Limpieza',
  'Otros',
];

type Formulario = {
  codigo: string;
  nombre: string;
  categoria: string;
  cantidad: string;
  precio: string;
};

const FORMULARIO_VACIO: Formulario = {
  codigo: '',
  nombre: '',
  categoria: '',
  cantidad: '',
  precio: '',
};

type Mensaje = {
  texto: string;
  error: boolean;
} | null;

export default function App() {
  return (
    <SafeAreaProvider>
      <PantallaInventario />
    </SafeAreaProvider>
  );
}

function PantallaInventario() {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [eliminandoCodigo, setEliminandoCodigo] = useState<string | null>(null);
  const [codigoEnEdicion, setCodigoEnEdicion] = useState<string | null>(null);
  const listaRef = useRef<FlatList<Producto>>(null);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [formulario, setFormulario] =
    useState<Formulario>({ ...FORMULARIO_VACIO });
  const [mensaje, setMensaje] = useState<Mensaje>(null);

  const mostrarError = (error: unknown) => {
    setMensaje({
      texto: error instanceof ErrorApi
        ? error.errores.join('\n')
        : 'No se pudo completar la operación.',
      error: true,
    });
  };

  // GET: Obtener los productos de la API
  const cargarProductos = useCallback(async () => {
    setCargando(true);

    try {
      const datos = await productoApi.listar();

      setProductos(datos);

      // Limpiar errores anteriores si la conexión se recupera
      setMensaje(actual =>
        actual?.error ? null : actual
      );

    } catch (error) {
      mostrarError(error);

    } finally {
      setCargando(false);
    }
  }, []);


  useEffect(() => {
    void cargarProductos();
  }, [cargarProductos]);

  // Actualizar campos del formulario
  const cambiar = (campo: keyof Formulario, valor: string) => {
    setFormulario(actual => ({
      ...actual,
      [campo]: valor,
    }));
  };

  // POST: Registrar producto
  const guardarProducto = async () => {
    if (guardando) return;

    const codigo = formulario.codigo.trim().toUpperCase();
    const nombre = formulario.nombre.trim();
    const categoria = formulario.categoria;
    const cantidadTexto = formulario.cantidad.trim();
    const precioTexto = formulario.precio.trim().replace(',', '.');

    if (!codigo || codigo.length > 30 ||
      !nombre || nombre.length > 100) {
      setMensaje({
        texto: 'Ingresa un código y un nombre válidos.',
        error: true,
      });
      return;
    }

    if (!CATEGORIAS.includes(categoria)) {
      setMensaje({
        texto: 'Selecciona una categoría válida.',
        error: true,
      });
      return;
    }

    const cantidad = Number(cantidadTexto);
    const precio = Number(precioTexto);

    if (!/^\d+$/.test(cantidadTexto) ||
      !Number.isSafeInteger(cantidad) ||
      cantidad > 999999) {
      setMensaje({
        texto: 'La cantidad debe ser un entero entre 0 y 999999.',
        error: true,
      });
      return;
    }

    if (!/^\d+(\.\d{1,2})?$/.test(precioTexto) ||
      !Number.isFinite(precio) ||
      precio > 99999999) {
      setMensaje({
        texto: 'El precio debe ser válido y tener máximo dos decimales.',
        error: true,
      });
      return;
    }

    const nuevoProducto: NuevoProducto = {
      codigo,
      nombre,
      categoria,
      cantidad,
      precio,
    };

    const codigoOriginal = codigoEnEdicion;

    setGuardando(true);
    setMensaje(null);

    try {
      if (codigoOriginal === null) {
        // Registrar un producto nuevo
        await productoApi.agregar(nuevoProducto);
      } else {
        // Actualizar un producto existente
        await productoApi.actualizar(
          codigoOriginal,
          nuevoProducto
        );
      }

      // Limpiar formulario
      setFormulario({ ...FORMULARIO_VACIO });
      setCodigoEnEdicion(null);
      setMostrarFormulario(false);

      // Actualizar productos desde la API
      await cargarProductos();

      setMensaje({
        texto: codigoOriginal === null
          ? 'Producto registrado correctamente.'
          : 'Producto actualizado correctamente.',
        error: false,
      });

    } catch (error) {
      mostrarError(error);
    } finally {
      setGuardando(false);
    }
  };

  // Cargar un producto en el formulario para editarlo
  const editarProducto = (producto: Producto) => {
    setCodigoEnEdicion(producto.codigo);

    setFormulario({
      codigo: producto.codigo,
      nombre: producto.nombre,
      categoria: producto.categoria,
      cantidad: String(producto.cantidad),
      precio: Number(producto.precio).toFixed(2),
    });

    setMostrarFormulario(true);
    setMensaje(null);

    // Subir al formulario
    listaRef.current?.scrollToOffset({
      offset: 0,
      animated: true,
    });
  };

  // Abrir o cerrar el formulario de registro
  const alternarFormulario = () => {
    setFormulario({ ...FORMULARIO_VACIO });
    setCodigoEnEdicion(null);
    setMostrarFormulario(actual => !actual);
    setMensaje(null);
  };

  // DELETE: Eliminar un producto mediante su código
  const eliminarProducto = async (producto: Producto) => {
    if (eliminandoCodigo !== null) return;

    setEliminandoCodigo(producto.codigo);
    setMensaje(null);

    try {
      await productoApi.eliminar(producto.codigo);

      setMensaje({
        texto: `Producto "${producto.nombre}" eliminado correctamente.`,
        error: false,
      });

      // Actualizar el listado desde la API
      await cargarProductos();
    } catch (error) {
      mostrarError(error);
    } finally {
      setEliminandoCodigo(null);
    }
  };

  // Solicitar confirmación antes de eliminar
  const confirmarEliminacion = (producto: Producto) => {
    Alert.alert(
      'Eliminar producto',
      `¿Estás seguro de eliminar "${producto.nombre}"? Esta acción no se puede deshacer.`,
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => {
            void eliminarProducto(producto);
          },
        },
      ]
    );
  };


  // Tarjetas de los productos
  const renderProducto = ({ item }: { item: Producto }) => (
    <View style={styles.tarjeta}>

      <View style={styles.fila}>
        <Text style={styles.nombre}>
          {item.nombre}
        </Text>

        <Text style={styles.codigo}>
          #{item.codigo}
        </Text>
      </View>

      <Text style={styles.categoria}>
        {item.categoria}
      </Text>

      <View style={styles.detalles}>
        <View>
          <Text style={styles.etiqueta}>Cantidad</Text>
          <Text style={styles.valor}>{item.cantidad}</Text>
        </View>

        <View>
          <Text style={styles.etiqueta}>Precio</Text>
          <Text style={styles.precio}>
            ${Number(item.precio).toFixed(2)}
          </Text>
        </View>
      </View>

      {/* Botones de acciones */}
      <View style={styles.acciones}>

        {/* EDITAR */}
        <Pressable
          style={[
            styles.botonEditar,
            (guardando || eliminandoCodigo !== null) &&
            styles.botonDeshabilitado,
          ]}
          onPress={() => editarProducto(item)}
          disabled={guardando || eliminandoCodigo !== null}
          accessibilityRole="button"
          accessibilityLabel={'Editar producto ' + item.nombre}
        >
          <Text style={styles.textoEditar}>
            Editar
          </Text>
        </Pressable>

        {/* ELIMINAR */}
        <Pressable
          style={[
            styles.botonEliminar,
            (guardando || eliminandoCodigo !== null) &&
            styles.botonDeshabilitado,
          ]}
          onPress={() => confirmarEliminacion(item)}
          disabled={guardando || eliminandoCodigo !== null}
          accessibilityRole="button"
          accessibilityLabel={'Eliminar producto ' + item.nombre}
        >
          <Text style={styles.textoEliminar}>
            {eliminandoCodigo === item.codigo
              ? 'Eliminando...'
              : 'Eliminar'}
          </Text>
        </Pressable>

      </View>
    </View>
  );


  return (
    <SafeAreaView style={styles.contenedor}>
      <KeyboardAvoidingView
        style={styles.contenedor}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <FlatList
          ref={listaRef}
          data={productos}
          keyExtractor={item => String(item.id)}
          renderItem={renderProducto}
          refreshing={cargando}
          onRefresh={cargarProductos}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.contenido}
          ListHeaderComponent={
            <View>
              <Text
                style={styles.titulo}
                accessibilityRole="header"
              >
                StockPilot
              </Text>

              <Text style={styles.subtitulo}>
                Control de inventario
              </Text>

              <View style={styles.resumen}>
                <Text style={styles.resumenEtiqueta}>
                  Productos registrados
                </Text>
                <Text style={styles.resumenNumero}>
                  {productos.length}
                </Text>
              </View>

              <Pressable
                style={styles.botonPrincipal}
                onPress={alternarFormulario}
                accessibilityRole="button"
                accessibilityLabel={
                  mostrarFormulario
                    ? 'Cerrar formulario de registro'
                    : 'Registrar nuevo producto'
                }
                accessibilityState={{ expanded: mostrarFormulario }}
              >
                <Text style={styles.textoBoton}>
                  {mostrarFormulario
                    ? 'Cerrar formulario'
                    : '+ Registrar producto'}
                </Text>
              </Pressable>

              {mostrarFormulario && (
                <View style={styles.formulario}>
                  <Text style={styles.seccion}>
                    {codigoEnEdicion === null
                      ? 'Nuevo producto'
                      : 'Editar producto'}
                  </Text>

                  <Text style={styles.etiquetaCampo}>
                    Código del producto
                  </Text>
                  <TextInput
                    style={styles.campo}
                    placeholder="Ej. P001"
                    value={formulario.codigo}
                    onChangeText={v => cambiar('codigo', v)}
                    autoCapitalize="characters"
                    maxLength={30}
                    accessibilityLabel="Código del producto"
                  />

                  <Text style={styles.etiquetaCampo}>
                    Nombre del producto
                  </Text>
                  <TextInput
                    style={styles.campo}
                    placeholder="Ej. Teclado"
                    value={formulario.nombre}
                    onChangeText={v => cambiar('nombre', v)}
                    maxLength={100}
                    accessibilityLabel="Nombre del producto"
                  />

                  <Text style={styles.etiquetaCampo}>
                    Categoría
                  </Text>
                  <View style={styles.categorias}>
                    {CATEGORIAS.map(categoria => (
                      <Pressable
                        key={categoria}
                        style={[
                          styles.opcionCategoria,
                          formulario.categoria === categoria &&
                          styles.categoriaSeleccionada,
                        ]}
                        onPress={() => cambiar('categoria', categoria)}
                        accessibilityRole="button"
                        accessibilityLabel={'Categoría ' + categoria}
                        accessibilityState={{
                          selected: formulario.categoria === categoria,
                        }}
                      >
                        <Text
                          style={[
                            styles.textoCategoria,
                            formulario.categoria === categoria &&
                            styles.textoSeleccionado,
                          ]}
                        >
                          {categoria}
                        </Text>
                      </Pressable>
                    ))}
                  </View>

                  <Text style={styles.etiquetaCampo}>
                    Cantidad
                  </Text>
                  <TextInput
                    style={styles.campo}
                    placeholder="Ej. 15"
                    value={formulario.cantidad}
                    onChangeText={v => cambiar('cantidad', v)}
                    keyboardType="number-pad"
                    accessibilityLabel="Cantidad del producto"
                  />

                  <Text style={styles.etiquetaCampo}>
                    Precio unitario ($)
                  </Text>
                  <TextInput
                    style={styles.campo}
                    placeholder="Ej. 12.50"
                    value={formulario.precio}
                    onChangeText={v => cambiar('precio', v)}
                    keyboardType="decimal-pad"
                    accessibilityLabel="Precio unitario en dólares"
                  />

                  <Pressable
                    style={[
                      styles.botonGuardar,
                      guardando && styles.botonDeshabilitado,
                    ]}
                    onPress={() => void guardarProducto()}
                    disabled={guardando}
                    accessibilityRole="button"
                    accessibilityLabel={
                      codigoEnEdicion === null
                        ? 'Guardar producto'
                        : 'Guardar cambios'
                    }
                  >
                    <Text style={styles.textoBoton}>
                      {guardando
                        ? 'Guardando...'
                        : codigoEnEdicion === null
                          ? 'Guardar producto'
                          : 'Guardar cambios'}
                    </Text>
                  </Pressable>
                </View>
              )}

              {mensaje && (
                <Text
                  style={[
                    styles.mensaje,
                    mensaje.error
                      ? styles.mensajeError
                      : styles.mensajeExito,
                  ]}
                  accessibilityLiveRegion="polite"
                >
                  {mensaje.texto}
                </Text>
              )}

              <View style={styles.fila}>
                <Text style={styles.seccion}>Mis productos</Text>

                <Pressable
                  style={styles.botonActualizar}
                  onPress={() => void cargarProductos()}
                  disabled={cargando}
                  accessibilityRole="button"
                  accessibilityLabel="Actualizar productos"
                >
                  <Text style={styles.textoActualizar}>
                    Actualizar
                  </Text>
                </Pressable>
              </View>
            </View>
          }
          ListEmptyComponent={
            cargando ? (
              <ActivityIndicator size="large" color="#167347" />
            ) : !mensaje?.error ? (
              <Text style={styles.vacio}>
                No hay productos registrados.
              </Text>
            ) : undefined
          }
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const VERDE = '#167347';

const styles = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: '#F3F6F5' },
  contenido: { padding: 20, paddingBottom: 50, flexGrow: 1 },
  titulo: { fontSize: 30, fontWeight: 'bold', color: VERDE },
  subtitulo: {
    fontSize: 15, color: '#667085',
    marginTop: 4, marginBottom: 24,
  },
  resumen: {
    backgroundColor: VERDE, padding: 22,
    borderRadius: 14, marginBottom: 20,
  },
  resumenEtiqueta: { color: '#E5F5EA', fontSize: 15 },
  resumenNumero: {
    color: 'white', fontSize: 36,
    fontWeight: 'bold', marginTop: 8,
  },
  fila: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 12,
  },
  seccion: {
    fontSize: 20, fontWeight: 'bold',
    color: '#202A25', flexShrink: 1,
  },
  botonPrincipal: {
    backgroundColor: VERDE, minHeight: 48,
    borderRadius: 10, alignItems: 'center',
    justifyContent: 'center', marginBottom: 20,
    paddingHorizontal: 12,
  },
  textoBoton: {
    color: 'white', fontSize: 16, fontWeight: 'bold',
  },
  formulario: {
    backgroundColor: 'white', padding: 18,
    borderRadius: 12, marginBottom: 20,
    borderWidth: 1, borderColor: '#E0E8E3',
  },
  etiquetaCampo: {
    fontSize: 15, fontWeight: '600',
    color: '#344054', marginTop: 16, marginBottom: 7,
  },
  campo: {
    minHeight: 48, backgroundColor: '#FFFFFF',
    borderWidth: 1, borderColor: '#98A2B3',
    borderRadius: 8, paddingHorizontal: 12,
    fontSize: 16, color: '#202A25',
  },
  categorias: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 8,
  },
  opcionCategoria: {
    minHeight: 48, paddingHorizontal: 14,
    borderRadius: 8, borderWidth: 1,
    borderColor: '#CBD5D1',
    alignItems: 'center', justifyContent: 'center',
  },
  categoriaSeleccionada: {
    backgroundColor: VERDE, borderColor: VERDE,
  },
  textoCategoria: {
    color: '#344054', fontSize: 14,
  },
  textoSeleccionado: {
    color: 'white', fontWeight: 'bold',
  },
  botonGuardar: {
    backgroundColor: VERDE, minHeight: 48,
    borderRadius: 8, justifyContent: 'center',
    alignItems: 'center', marginTop: 24,
  },
  botonDeshabilitado: { opacity: 0.6 },
  botonActualizar: {
    backgroundColor: '#E0F2E6', borderRadius: 8,
    minHeight: 48, minWidth: 48, paddingHorizontal: 14,
    justifyContent: 'center', alignItems: 'center',
  },
  textoActualizar: {
    color: VERDE, fontWeight: '600',
  },
  tarjeta: {
    backgroundColor: 'white', padding: 18,
    borderRadius: 12, marginBottom: 12,
    borderWidth: 1, borderColor: '#E0E8E3',
  },
  nombre: {
    fontSize: 18, fontWeight: 'bold',
    color: '#202A25', flexShrink: 1,
  },
  codigo: {
    color: '#667085', fontSize: 13, marginLeft: 8,
  },
  categoria: {
    fontSize: 14, color: VERDE, marginBottom: 16,
  },
  detalles: {
    flexDirection: 'row', justifyContent: 'space-between',
    borderTopWidth: 1, borderTopColor: '#EFF2F0',
    paddingTop: 12,
  },
  etiqueta: { fontSize: 13, color: '#667085' },
  valor: {
    fontSize: 17, fontWeight: '600', color: '#202A25',
  },
  precio: {
    fontSize: 19, fontWeight: 'bold', color: VERDE,
  },
  mensaje: {
    padding: 14, borderRadius: 8,
    marginBottom: 16, fontSize: 14,
  },
  mensajeError: {
    backgroundColor: '#FDE8E8', color: '#B42318',
  },
  mensajeExito: {
    backgroundColor: '#DCFCE7', color: '#166534',
  },
  vacio: {
    textAlign: 'center', marginTop: 30,
    color: '#667085',
  },
  acciones: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },

  botonEditar: {
    flex: 1,
    backgroundColor: '#E0F2E6',
    minHeight: 48,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },

  textoEditar: {
    color: '#167347',
    fontSize: 15,
    fontWeight: 'bold',
  },

  botonEliminar: {
    flex: 1,
    backgroundColor: '#FDE8E8',
    minHeight: 48,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },

  textoEliminar: {
    color: '#B42318',
    fontSize: 15,
    fontWeight: 'bold',
  },
});