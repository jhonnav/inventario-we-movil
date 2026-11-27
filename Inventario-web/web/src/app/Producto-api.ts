import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

// Estructura de un producto registrado
export interface Producto {
  id: number;
  codigo: string;
  nombre: string;
  categoria: string;
  cantidad: number;
  precio: number;
}

// Datos necesarios para registrar o actualizar
export interface NuevoProducto {
  codigo: string;
  nombre: string;
  categoria: string;
  cantidad: number;
  precio: number;
}

@Injectable({
  providedIn: 'root'
})
export class ProductoApi {

  private readonly http = inject(HttpClient);

  // Después de desplegar, reemplazar por la URL pública de Render:
  // 'https://NOMBRE-DEL-SERVICIO.onrender.com/api/productos'
  private readonly url = 'https://inventario-we-movil.onrender.com/api/productos';

  // GET: Obtener todos los productos
  listar() {
    return this.http.get<Producto[]>(this.url);
  }

  // GET: Obtener un producto por su código
  obtener(codigo: string) {
    return this.http.get<Producto>(
      `${this.url}/${encodeURIComponent(codigo)}`
    );
  }

  // POST: Registrar un producto
  agregar(producto: NuevoProducto) {
    return this.http.post<Producto>(
      this.url,
      producto
    );
  }

  // PUT: Actualizar un producto existente
  actualizar(codigo: string, producto: NuevoProducto) {
    return this.http.put<Producto>(
      `${this.url}/${encodeURIComponent(codigo)}`,
      producto
    );
  }

  // DELETE: Eliminar un producto
  eliminar(codigo: string) {
    return this.http.delete<void>(
      `${this.url}/${encodeURIComponent(codigo)}`
    );
  }
}