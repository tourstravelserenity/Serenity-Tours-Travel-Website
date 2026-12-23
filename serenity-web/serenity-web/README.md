# Serenity Tours & Travel

Sitio web de Serenity Tours & Travel S.R.L. Es una página estática: no necesita instalación, servidor ni base de datos.

## Archivos

| Archivo | Qué es |
|---|---|
| `index.html` | La página completa: textos, estilos y formulario de reserva |
| `img/portada.webp`, `img/portada-m.webp` | Foto de portada para computadora y celular |
| `img/ballena.webp`, `img/casas.webp`, `img/cayo.webp` | Fotos de la excursión |
| `img/logo.svg` | Logo en formato vectorial, también es el icono de la pestaña |
| `fuentes/` | Letras MuseoModerno y Quicksand con su licencia abierta (OFL) |
| `CREDITOS.md` | Autores y licencias de las fotos |

## Publicación

El sitio se publica con Cloudflare, conectado a este repositorio. El archivo `wrangler.jsonc` de la raíz indica que la página está en `serenity-web/serenity-web`. No muevas ni renombres esas carpetas. Cada cambio en la rama `main` debe publicarse solo.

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
