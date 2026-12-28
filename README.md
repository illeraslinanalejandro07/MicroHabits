# MicroHabits

> **Tus microhábitos clave en tu pantalla de inicio. Un toque, cero apps que abrir, cero culpa.**

**MicroHabits** es una aplicación nativa para iOS 17+ diseñada con filosofía **Widget-First** y **Modo Rescate (Cero Culpa)**. En lugar de listas interminables y gráficas complejas, se centra en **1 a 4 microhábitos diarios** que puedes marcar directamente desde la pantalla de inicio o de bloqueo sin abrir la app.

---

## ✨ Características principales (v1.0.0)

- **Widgets interactivos reales (`WidgetKit` + `AppIntents`):**
  - **Small (2×2):** Foco en 1 hábito con botón central de completado, tira visual de los últimos 7 días y botón discreto `½` de rescate.
  - **Medium (4×2):** Panel diario con hasta 3 microhábitos interactivos y ciclo de toque inteligente (`Pendiente ○ → Completo ● → Rescate ◐ → Pendiente ○`).
  - **Pantalla de bloqueo (`.accessoryCircular` y `.accessoryRectangular`):** Anillo de progreso diario y vista rápida de rachas.
- **Modo Rescate (`½`) y Rachas sin Culpa:**
  - Cada hábito tiene su **meta normal** (ej. *Leer 20 min*) y una **versión micro de rescate** para días caóticos (ej. *Leer 2 páginas*).
  - Al marcar el modo rescate (`◐`), el día suma consistencia mínima y **tu racha sigue viva**.
  - Soporte de **meta semanal flexible** (`5`, `6` o `7` días por semana) para permitir días de descanso reales sin volver el contador a cero.
- **Diseño "Quiet Minimalism":**
  - Paleta curada de 6 acentos sobrios (Salvia, Terracota, Índigo, Ámbar, Ciruela y Grafito), adaptable a modo claro, modo oscuro y widgets tintados de iOS (`.widgetAccentable()`).
- **Calendario y Mapa de Calor Mensual:**
  - Vista de detalle con racha actual, mejor racha, consistencia de 30 días, conteo de rescates y edición retroactiva tocando cualquier día del calendario.
- **100 % Privado y Local (`SwiftData` + App Groups):**
  - Sin cuentas, sin servidores externos y con recordatorios locales suaves opcionales (`UserNotifications`).

---

## 🗂️ Arquitectura del proyecto

```text
MicroHabits/
├── MicroHabits.xcodeproj/     # Proyecto Xcode listo para abrir y compilar
├── project.yml                # Especificación opcional para XcodeGen
├── Shared/                    # Código compartido (App + Widget Extension)
│   ├── SharedModelContainer.swift
│   ├── HabitModels.swift
│   ├── ToggleHabitIntent.swift
│   └── HabitStatusGlyph.swift
├── App/                       # Aplicación principal SwiftUI
│   ├── MicroHabitsApp.swift
│   ├── TodayView.swift
│   ├── HabitDetailView.swift
│   ├── HabitFormView.swift
│   ├── NotificationManager.swift
│   ├── MicroHabits.entitlements
│   └── Assets.xcassets/
└── Widget/                    # Extensión WidgetKit interactiva
    ├── MicroHabitsWidget.swift
    ├── MicroHabitsWidget.entitlements
    └── Info.plist
```

---

## 🚀 Cómo abrir y ejecutar en Xcode

1. Clona el repositorio o descarga el código desde la sección **Releases**:
   ```bash
   git clone https://github.com/illeraslinanalejandro07/MicroHabits.git
   cd MicroHabits
   ```
2. Abre `MicroHabits.xcodeproj` en **Xcode 15.2+** (con SDK iOS 17 o superior).
3. En **Signing & Capabilities** de los dos targets (`MicroHabits` y `MicroHabitsWidgetExtension`), selecciona tu **Team** de Apple ID y verifica que el **App Group** `group.com.illeras.microhabits` esté activo en ambos.
4. Ejecuta el esquema `MicroHabits` en un simulador de iPhone o en tu dispositivo físico.
5. Mantén pulsada la pantalla de inicio del iPhone → **Editar → Añadir widget → MicroHabits**.

*(Opcional: si utilizas [XcodeGen](https://github.com/yonaskolb/XcodeGen), puedes regenerar el proyecto en cualquier momento ejecutando `xcodegen generate`).*

---

## 📄 Licencia

Distribuido bajo la licencia **MIT**. Consulta el archivo [LICENSE](LICENSE) para más información.
