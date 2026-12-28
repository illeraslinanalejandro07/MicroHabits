# Changelog

Todos los cambios notables de **MicroHabits** se documentan en este archivo.

## [1.0.0] - 2026-12-28

### Añadido
- **Widgets interactivos en iOS 17+ (`WidgetKit` + `AppIntents`):**
  - Formato **Small (2×2)** con acción principal de completado, historial de 7 días y botón `½` de rescate.
  - Formato **Medium (4×2)** con panel diario de hasta 3 hábitos y ciclo de toque directo (`○ → ● → ◐ → ○`).
  - Formatos de **Pantalla de Bloqueo** (`.accessoryCircular` y `.accessoryRectangular`).
- **Motor de rachas flexibles y Modo Rescate (`SwiftData` + App Groups):**
  - Dos niveles de cumplimiento diario: hábito completo (`●`) y microhábito de rescate (`◐`).
  - Meta semanal configurable (5 a 7 días/semana) para permitir días de descanso sin romper la racha.
- **Aplicación principal SwiftUI ("Quiet Minimalism"):**
  - Vista **Hoy / Ayer** con progreso diario, respuesta háptica y edición con un toque.
  - Vista de **Detalle de hábito** con estadísticas (racha actual, mejor racha, consistencia a 30 días) y calendario mensual interactivo.
  - Formulario de creación y edición con paleta curada de 6 colores, 16 iconos SF Symbols y recordatorios locales suaves.
  - Soporte para archivar y restaurar hábitos.
