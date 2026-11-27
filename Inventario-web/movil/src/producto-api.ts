const URL_API = process.env.EXPO_PUBLIC_API_URL ?? '';

// Estructura del producto almacenado en SQLite
export interface Producto {
    id: number;
    codigo: string;
    nombre: string;
    categoria: string;
    cantidad: number;
    precio: number;
}

// Datos para registrar un producto
export interface NuevoProducto {
    codigo: string;
    nombre: string;
    categoria: string;
    cantidad: number;
    precio: number;
}

// Manejar los errores que devuelve la API
export class ErrorApi extends Error {
    errores: string[];
    estado?: number;

    constructor(errores: string[], estado?: number) {
        super(errores.join(' '));
        this.name = 'ErrorApi';
        this.errores = errores;
        this.estado = estado;
    }
}

// Función para realizar solicitudes HTTP
async function solicitar<T>(
    ruta: string,
    opciones: RequestInit = {}
): Promise<T> {
    let respuesta: Response;

    try {
        respuesta = await fetch(URL_API + ruta, {
            ...opciones,
            headers: {
                'Content-Type': 'application/json'
            }
        });
    } catch {
        throw new ErrorApi([
            'No se pudo conectar con la API. Verifica tu conexión a internet e intenta de nuevo.'
        ]);
    }

    // La eliminación devuelve HTTP 204 sin contenido
    if (respuesta.status === 204) {
        return undefined as T;
    }

    const cuerpo = await respuesta.json().catch(() => null);

    if (!respuesta.ok) {
        const errores = Array.isArray(cuerpo?.errores)
            ? cuerpo.errores
            : ['Ocurrió un error inesperado en el servidor.'];

        throw new ErrorApi(errores, respuesta.status);
    }

    return cuerpo as T;
}

// Operaciones disponibles en el inventario
export const productoApi = {

    // GET: Listar productos
    listar: () =>
        solicitar<Producto[]>(''),

    // POST: Registrar producto
    agregar: (producto: NuevoProducto) =>
        solicitar<Producto>('', {
            method: 'POST',
            body: JSON.stringify(producto)
        }),

    // PUT: Actualizar producto por código
    actualizar: (codigoOriginal: string, producto: NuevoProducto) =>
        solicitar<Producto>(
            `/${encodeURIComponent(codigoOriginal)}`,
            { method: 'PUT',
            body: JSON.stringify(producto),}
        ),

    // DELETE: Eliminar producto por código
    eliminar: (codigo: string) =>
        solicitar<void>(
            `/${encodeURIComponent(codigo)}`,
            { method: 'DELETE' }
        )
};