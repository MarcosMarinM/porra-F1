# La Carrera Más Surrealist · F1 2.0 (Firebase Spark Edition)

Plataforma web PWA de porras de Fórmula 1 construida con **React + TypeScript + Vite + Tailwind CSS + Firebase (Plan Spark 100 % gratuito)**, migrada desde la aplicación R Shiny original (archivada en `legacy-shiny/` y conservada intacta en la rama `main`).

## Novedades de la v2.0

- **Login con Google + Superlicencia de 3 letras:** acceso en 1 toque con cuenta de Google y perfil cosmético estilo torre de tiempos de F1 (código de 3 letras mayúsculas `/^[A-Z]{3}$/` + color personalizable).
- **Sistema Multiliga (Públicas y Privadas):**
  - **Ligas Privadas:** con código/enlace de invitación (`?join=CODE`) y límite configurable de jugadores (por defecto **10**).
  - **Ligas Públicas:** abiertas al mundo en directorio público con **acceso infinito**.
  - **Admin por liga (su creador):** elige **Parque Cerrado** (porras ocultas hasta el inicio de sesión) o **Porras Abiertas**, regla anti-copia del 75 %, plazas y gestión de miembros.
- **Cierre automático en `date_start`:** cuenta atrás en vivo con semáforo F1 de 5 luces y bloqueo criptográfico a nivel servidor en *Firestore Security Rules* usando el reloj oficial de OpenF1.
- **Constructor Visual de Parrilla:** selección táctil de Top-5 con fotos oficiales y colores de escudería de OpenF1, slots dedicados para 🚀 Vuelta Rápida y 🐢 Premio Mazepin, y **Radar Anti-Copia 75 % en vivo**.
- **Telemetría F1 TV:** clasificación con GAP/INT y desglose de los 7 criterios reglamentarios de desempate, Evolución en 3 modos (Puntos, Posición, Gap líder), comparador **Cara a Cara**, **12 Premios Divertidos** con podio Top-3, Heatmap, Historial con soporte Parque Cerrado y **compartir nativo a WhatsApp**.
- **Dirección de Carrera (Super-Admin):** sincronización OpenF1, editor de overrides de Mazepin/VR/sanciones FIA desde el móvil, carga de `translations.json` privado en Firestore sin exponerlo en GitHub, importador CSV de Google Sheets y backups JSON.

## Desarrollo Local

```bash
npm install
npm run dev       # Arranca en modo Demo interactivo si aún no tienes .env
npm test          # Tests unitarios del reglamento, desempates, 75% y 12 premios
npm run build     # Build de producción para Firebase Hosting
```

## Puesta en marcha en Firebase (0 € / Plan Spark)

Sigue la guía detallada paso a paso en [FIREBASE_SETUP.md](./FIREBASE_SETUP.md).
