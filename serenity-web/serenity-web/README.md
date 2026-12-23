# Serenity Tours & Travel

Sitio web y sistema de reservas de Serenity Tours & Travel S.R.L. Funciona en Cloudflare y se publica solo con cada cambio en la rama `main`.

| Ruta | Qué es |
|---|---|
| `serenity-web/serenity-web/index.html` | Página pública y formulario de reserva |
| `serenity-web/serenity-web/panel/index.html` | Panel privado de reservas |
| `serenity-web/serenity-web/img`, `fuentes` | Fotos, logo y letras (licencia OFL) |
| `servidor/index.js` | Reservas, cupos, comprobantes y acceso al panel |
| `servidor/fotos.js` | Fotos que se intercalan cada semana |
| `wrangler.jsonc` | Configuración de Cloudflare. No la muevas ni cambies los nombres |

## Cambios frecuentes

- **Precios, cupos, paradas, límite de pago y qué incluye:** en el panel, botón "Editar salida". La web los toma de ahí.
- **Textos, recorrido, qué llevar y condiciones:** en `EXC` y `SALIDAS`, dentro de `index.html`.
- **Fotos:** sigue las notas de `servidor/fotos.js`.

## Seguridad

La clave del panel es el secreto `PANEL_CLAVE` de Cloudflare. No subas a este repositorio claves, cuentas bancarias, listas de pasajeros ni archivos CSV: es público.
