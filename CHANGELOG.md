# Changelog

Todos los cambios notables de **MicroHabits** se documentan en este archivo.

## [1.1.0] - 2026-12-28

### Añadido
- **Versión PWA instalable en iPhone sin Mac (`docs/` + GitHub Pages):**
  - Experiencia completa *Quiet Minimalism* a pantalla completa desde Safari (*Añadir a pantalla de inicio*), 100 % offline mediante Service Worker (`sw.js`).
  - Simulador/panel interactivo de los widgets **Medium (4×2)** y **Small (2×2)** integrado en la pantalla principal.
  - Motor idéntico de Modo Rescate (`½`), rachas flexibles (`5`, `6` o `7` días/semana) y calendario mensual interactivo.
  - Exportación de recordatorios nativos al Calendario de iPhone (`.ics`) y copias de seguridad privadas (`.json`).
- **Widget real para pantalla de inicio de iOS vía Scriptable (`docs/scriptable/MicroHabits.js`):**
  - Renderizado nativo de los formatos Small y Medium con los 3 estados (`○`, `◐`, `●`), modo claro/oscuro dinámico, toque directo para cambiar de estado y sincronización en 1 toque desde la PWA (`scriptable:///run`).

## [1.0.0] - 2026-12-28

### Añadido
- **Proyecto nativo iOS 17+ (`SwiftUI` + `SwiftData` + `WidgetKit` + `AppIntents`):**
  - Formatos de widget Small (2×2), Medium (4×2) y Pantalla de Bloqueo (`.accessoryCircular` y `.accessoryRectangular`).
  - Motor de rachas flexibles y Modo Rescate con App Group compartido.
  - Vista Hoy/Ayer, Detalle con calendario mensual interactivo, formulario y recordatorios locales.
