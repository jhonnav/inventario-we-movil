# StockPilot – Aplicación móvil

## 1. Descripción del proyecto

StockPilot es un sistema de control de inventario que permite administrar los productos de un negocio mediante una aplicación web y una aplicación móvil.

Esta versión móvil fue desarrollada utilizando **React Native y Expo**, consumiendo la misma API REST implementada en la APE-2, con el propósito de mantener sincronizada la información entre ambas aplicaciones.

## 2. Tecnologías utilizadas

| Tecnología | Descripción |
|---|---|
| React Native | Desarrollo de la aplicación móvil |
| Expo | Ejecución y pruebas de la aplicación |
| TypeScript | Desarrollo de componentes y lógica |
| Express | Servidor de la API REST |
| SQLite | Base de datos |
| Angular | Aplicación web original |
| Node.js | Entorno de ejecución del servidor |

## 3. Funcionalidades

La aplicación móvil permite:

- Consultar los productos registrados en el inventario.
- Registrar nuevos productos.
- Eliminar productos existentes.
- Validar los datos ingresados en el formulario.
- Mostrar mensajes de error cuando existen datos incorrectos.
- Informar al usuario cuando no se puede establecer conexión con la API.
- Consultar la información almacenada desde la aplicación web y móvil.

## 4. Arquitectura del sistema

El sistema utiliza una arquitectura cliente-servidor.

La aplicación móvil y la aplicación web realizan solicitudes HTTP hacia una API REST desarrollada con Express, que procesa las operaciones y accede a la base de datos SQLite.

**Flujo de comunicación:**

React Native / Expo → API REST Express → SQLite

Angular → API REST Express → SQLite

## 5. Requisitos previos

Para ejecutar el proyecto se necesita:

- Node.js instalado.
- npm.
- Expo CLI mediante npx.
- Expo Go instalado en un dispositivo Android.
- Un computador y un dispositivo móvil conectados a la misma red Wi-Fi.

## 6. Instalación y ejecución

### 6.1. Iniciar el servidor API

Abrir una terminal y acceder a la carpeta de la API:

```bash
cd api
```

Instalar las dependencias:

```bash
npm install
```

Iniciar el servidor:

```bash
npm run dev
```

La API estará disponible en el puerto 3000:

```text
http://localhost:3000
```

### 6.2. Configurar la conexión desde el dispositivo móvil

Para que la aplicación móvil pueda comunicarse con la API, se debe utilizar la dirección IP local del computador en lugar de localhost.

Ejemplo:

```text
http://192.168.X.X:3000
```

Se debe reemplazar `192.168.X.X` por la dirección IPv4 real del computador.

La dirección debe configurarse en el archivo de conexión utilizado por la aplicación móvil.

**Importante:** El computador y el dispositivo móvil deben estar conectados a la misma red Wi-Fi. También se debe permitir la comunicación a través del firewall.

### 6.3. Iniciar la aplicación móvil

Abrir una segunda terminal y acceder a la carpeta de la aplicación móvil:

```bash
cd movil
```

Instalar las dependencias:

```bash
npm install
```

Iniciar Expo:

```bash
npx expo start
```

Escanear el código QR generado utilizando Expo Go en el dispositivo Android.

## 7. API REST utilizada

La aplicación móvil consume los siguientes endpoints:

| Método | Endpoint | Descripción |
|---|---|---|
| GET | /api/productos | Consultar productos |
| POST | /api/productos | Registrar productos |
| PUT | /api/productos/:id | Actualizar productos |
| DELETE | /api/productos/:id | Eliminar productos |

## 8. Validaciones y manejo de errores

La aplicación contempla el manejo de respuestas de la API para informar al usuario sobre situaciones como:

- Error 400: datos incorrectos o validaciones incumplidas.
- Error 409: conflicto por código de producto duplicado.
- Error de conexión: cuando no es posible comunicarse con el servidor.

## 9. Usabilidad y accesibilidad

Se consideran los siguientes criterios para facilitar el uso de la aplicación móvil:

- Campos de entrada con teclado adecuado según el tipo de dato.
- Áreas táctiles de al menos 48 × 48.
- Actualización de la lista mediante deslizamiento.
- Etiquetas accesibles para los elementos de la interfaz.
- Verificación de accesibilidad mediante TalkBack en Android.

## 10. Pruebas

Se realizan pruebas en un dispositivo Android mediante Expo Go para comprobar:

- Conexión con la API REST.
- Consulta de productos.
- Registro de productos.
- Validación de campos.
- Detección de códigos duplicados.
- Eliminación de productos.
- Manejo de errores de conexión.
- Accesibilidad y usabilidad de la interfaz.

## 11. Autores

**Proyecto:** StockPilot – Control de inventario.

**Integrantes:**
- Jhon Navarrete.
- Merly Zambrano.

**Asignatura:** [Nombre de la asignatura]

**Docente:** Ing. Tatiana Zambrano, Mtr. Sw.

**Institución:** Universidad Técnica de Manabí.

**Actividad:** APE-3.