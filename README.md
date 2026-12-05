# Servagrop — Sitio (Home + Agro)

Sitio estático, sin compilación. Contenido:

- `index.html` — Home
- `agro.html` — Producción › Agro
- `img/` — imágenes y videos de ambas páginas
- favicons y `site.webmanifest`

## Navegación entre páginas
- Home → Agro: menú (Producción › Agro), footer (Producción › Agro) y botón "Descubrí nuestro proceso productivo".
- Agro → Home: logo del menú.

## Publicar en Vercel (reemplazo)
1. En el repositorio de GitHub, borrar los archivos actuales (o subir encima).
2. Subir el contenido de esta carpeta (no la carpeta): Add file → Upload files → arrastrar todo → Commit.
3. Vercel redeploya solo. Framework: Other, sin build.

## Pendiente para el developer
- reCAPTCHA (formulario de Agro): reemplazar la clave de prueba por la real y validar del lado del servidor.
- Envío del formulario: conectar al backend/servicio de mails.
