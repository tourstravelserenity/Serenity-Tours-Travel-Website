# Serenity Tours & Travel

Sitio web de Serenity Tours & Travel S.R.L. Es una página estática: no necesita instalación, servidor ni base de datos.

## Archivos

| Archivo | Qué es |
|---|---|
| `index.html` | La página completa: textos, estilos y formulario de reserva |
| `img/portada.webp`, `img/portada-m.webp` | Foto de portada para computadora y celular |
| `img/ballena.webp`, `img/casas.webp`, `img/cayo.webp` | Fotos de la excursión |
| `img/logo.svg` | Logo en formato vectorial, también es el icono de la pestaña |
| `CREDITOS.md` | Autores y licencias de las fotos |
| `.nojekyll` | Le indica a GitHub Pages que sirva los archivos tal cual |

## Publicar con GitHub Pages

1. Crea un repositorio en GitHub y sube el contenido de esta carpeta. `index.html` debe quedar en la raíz.
2. Entra a **Settings > Pages**.
3. En **Source** elige **Deploy from a branch**, luego la rama `main` y la carpeta `/ (root)`.
4. Guarda. GitHub muestra ahí mismo la dirección del sitio.

## Cambios frecuentes

Todo está en `index.html`, dentro del bloque `<script>`:

- **Cupos:** en `SALIDAS`, cambia `ocupados` por la cantidad de personas confirmadas.
- **Precios, paradas, fechas y condiciones:** también en `SALIDAS`.
- **WhatsApp y correo:** constantes `WHATSAPP` y `CORREO`. Aparecen además en el pie de página.

Los cupos no se actualizan solos. Hay que cambiarlos a mano cada vez que se confirma una reserva.

## Cómo llegan las reservas

El formulario prepara un mensaje y lo abre en WhatsApp o en el correo del cliente. La página no guarda datos de los clientes.

## Seguridad

No subas a este repositorio cuentas bancarias, contraseñas, listas de pasajeros ni archivos CSV de reservas.
