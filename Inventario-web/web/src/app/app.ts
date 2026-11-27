import {
  Component,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';

import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import {
  Producto,
  NuevoProducto,
  ProductoApi
} from './Producto-api';

type Vista = 'inicio' | 'registro' | 'consulta';

const CATEGORIAS = [
  'Electrónica',
  'Oficina',
  'Limpieza',
  'Otros'
];

const STOCK_BAJO = 3;

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [ReactiveFormsModule, CurrencyPipe],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {

  private readonly api = inject(ProductoApi);
  private readonly fb = inject(FormBuilder);

  // Estado de la aplicación
  protected readonly categorias = CATEGORIAS;
  protected readonly vista = signal<Vista>('inicio');
  protected readonly productos = signal<Producto[]>([]);
  protected readonly busqueda = signal('');
  protected readonly codigoEnEdicion = signal<string | null>(null);

  protected readonly mensaje = signal('');
  protected readonly esError = signal(false);
  protected readonly cargando = signal(false);
  protected readonly guardando = signal(false);

  // Estadísticas del inventario
  protected readonly totalUnidades = computed(() =>
    this.productos().reduce(
      (total, producto) => total + producto.cantidad,
      0
    )
  );

  protected readonly stockBajo = computed(() =>
    this.productos().filter(
      producto => producto.cantidad <= STOCK_BAJO
    ).length
  );

  // Filtrar productos por código o nombre
  protected readonly filtrados = computed(() => {
    const texto = this.busqueda().trim().toLowerCase();

    return this.productos().filter(producto =>
      producto.codigo.toLowerCase().includes(texto) ||
      producto.nombre.toLowerCase().includes(texto)
    );
  });

  // Formulario reactivo
  protected readonly formulario = this.fb.nonNullable.group({
    codigo: ['', [
      Validators.required,
      Validators.maxLength(30),
      Validators.pattern(/.*\S.*/)
    ]],

    nombre: ['', [
      Validators.required,
      Validators.maxLength(100),
      Validators.pattern(/.*\S.*/)
    ]],

    categoria: ['', Validators.required],

    cantidad: [0, [
      Validators.required,
      Validators.min(0),
      Validators.max(999999),
      Validators.pattern(/^\d+$/)
    ]],

    precio: [0, [
      Validators.required,
      Validators.min(0),
      Validators.max(99999999),
      Validators.pattern(/^\d+(\.\d{1,2})?$/)
    ]]
  });

  // Cargar datos al iniciar
  ngOnInit(): void {
    this.cargar();
  }

  // Cambiar entre las tres pantallas
  protected navegar(destino: Vista): void {
    if (destino === 'registro') {
      this.limpiar();
    }

    this.vista.set(destino);
    this.mensaje.set('');
  }

  // Mostrar mensajes al usuario
  protected mostrar(texto: string, error = false): void {
    this.mensaje.set(texto);
    this.esError.set(error);
  }

  // GET: cargar productos desde la API
  protected cargar(): void {
    this.cargando.set(true);

    this.api.listar().subscribe({
      next: productos => {
        this.productos.set(productos);
        this.cargando.set(false);
      },

      error: () => {
        this.cargando.set(false);
        this.mostrar(
          'No se pudo conectar con la API. Intenta de nuevo en un momento.',
          true
        );
      }
    });
  }

  // Limpiar el formulario
  protected limpiar(): void {
    this.codigoEnEdicion.set(null);

    this.formulario.reset({
      codigo: '',
      nombre: '',
      categoria: '',
      cantidad: 0,
      precio: 0
    });

    this.formulario.markAsPristine();
    this.formulario.markAsUntouched();
  }

  // Cargar datos de un producto para editarlo
  protected editar(producto: Producto): void {
    this.codigoEnEdicion.set(producto.codigo);

    this.formulario.reset({
      codigo: producto.codigo,
      nombre: producto.nombre,
      categoria: producto.categoria,
      cantidad: producto.cantidad,
      precio: producto.precio
    });

    this.vista.set('registro');
    this.mensaje.set('');
  }

  // POST o PUT: guardar producto
  protected guardar(): void {
    if (this.formulario.invalid || this.guardando()) {
      this.formulario.markAllAsTouched();
      this.mostrar('Revisa los datos del formulario.', true);
      return;
    }

    const valores = this.formulario.getRawValue();

    const datos: NuevoProducto = {
      codigo: valores.codigo.trim().toUpperCase(),
      nombre: valores.nombre.trim(),
      categoria: valores.categoria,
      cantidad: valores.cantidad,
      precio: valores.precio
    };

    const original = this.codigoEnEdicion();

    const solicitud = original === null
      ? this.api.agregar(datos)
      : this.api.actualizar(original, datos);

    this.guardando.set(true);

    solicitud.subscribe({
      next: () => {
        this.guardando.set(false);
        this.limpiar();
        this.vista.set('consulta');

        this.mostrar(
          original === null
            ? 'Producto registrado correctamente.'
            : 'Producto actualizado correctamente.'
        );

        this.cargar();
      },

      error: (respuesta: HttpErrorResponse) => {
        this.guardando.set(false);
        this.mostrar(this.erroresApi(respuesta), true);
      }
    });
  }

  // DELETE: eliminar producto
  protected eliminar(producto: Producto): void {
    const confirmado = window.confirm(
      `¿Deseas eliminar el producto "${producto.nombre}"?`
    );

    if (!confirmado) return;

    this.api.eliminar(producto.codigo).subscribe({
      next: () => {
        this.mostrar('Producto eliminado correctamente.');
        this.cargar();
      },

      error: (respuesta: HttpErrorResponse) => {
        this.mostrar(this.erroresApi(respuesta), true);
      }
    });
  }

  // Estado del stock
  protected estado(producto: Producto): string {
    if (producto.cantidad === 0) return 'Agotado';
    if (producto.cantidad <= STOCK_BAJO) return 'Stock bajo';
    return 'Disponible';
  }

  // Interpretar errores de Express
  private erroresApi(respuesta: HttpErrorResponse): string {
    const errores = respuesta.error?.errores;

    if (
      Array.isArray(errores) &&
      errores.every(error => typeof error === 'string')
    ) {
      return errores.join(' ');
    }

    return 'No se pudo completar la operación.';
  }
}