# MicroHabits

> **Tus microhábitos clave en tu pantalla de inicio. Un toque, cero apps que abrir, cero culpa.**

**MicroHabits** incluye tanto la **aplicación nativa para iOS 17+ (`SwiftUI` + `SwiftData` + `WidgetKit`)** como una **versión PWA instalable en iPhone sin Mac + Widget para Scriptable**, lista para usar al instante desde Safari.

---

## 📱 Probar ahora mismo en tu iPhone (sin Mac, gratis y sin caducidad)

1. Abre en **Safari** desde tu iPhone:  
   👉 **https://illeraslinanalejandro07.github.io/MicroHabits/**
2. Toca el botón **Compartir** → **Añadir a pantalla de inicio**.
3. Abre **MicroHabits** desde tu pantalla de inicio: funciona a pantalla completa, con estética *Quiet Minimalism*, Modo Rescate (`½`), calendario mensual interactivo y 100 % offline.
4. **Para añadir también el Widget real en la pantalla de inicio de tu iPhone:**
   - Dentro de la app, pulsa el botón superior **`Widget iOS`**.
   - Instala gratis **Scriptable** desde la App Store, crea un script llamado `MicroHabits`, pega el código con un toque y pulsa **Enviar mis hábitos actuales a Scriptable**.

---

## ✨ Características principales

- **Widgets minimalistas e interactivos (Small `2×2` y Medium `4×2`):**
  - **Small (2×2):** Foco en 1 hábito con botón central de completado, tira visual de los últimos 7 días y botón discreto `½` de rescate.
  - **Medium (4×2):** Panel diario con hasta 3 microhábitos interactivos y ciclo de toque inteligente (`Pendiente ○ → Completo ● → Rescate ◐ → Pendiente ○`).
  - **Pantalla de bloqueo (en build nativo `WidgetKit`):** `.accessoryCircular` y `.accessoryRectangular`.
- **Modo Rescate (`½`) y Rachas sin Culpa:**
  - Cada hábito tiene su **meta normal** (ej. *Leer 20 min*) y una **versión micro de rescate** para días caóticos (ej. *Leer 2 páginas*).
  - Al marcar el modo rescate (`◐`), el día suma consistencia mínima y **tu racha sigue viva**.
  - Soporte de **meta semanal flexible** (`5`, `6` o `7` días por semana) para permitir días de descanso reales sin volver el contador a cero.
- **Diseño "Quiet Minimalism":**
  - Paleta curada de 6 acentos sobrios (Salvia, Terracota, Índigo, Ámbar, Ciruela y Grafito), adaptable a modo claro y modo oscuro.
- **Calendario y Mapa de Calor Mensual:**
  - Vista de detalle con racha actual, mejor racha, consistencia de 30 días, conteo de rescates y edición retroactiva tocando cualquier día del calendario.
- **100 % Privado y Local:**
  - Sin cuentas ni servidores externos, con exportación/importación de copias `.json` y recordatorios en el Calendario de iPhone (`.ics`).

---

## 🗂️ Arquitectura del repositorio

```text
MicroHabits/
├── docs/                      # PWA instalable en iPhone (GitHub Pages) + Widget Scriptable
│   ├── index.html
│   ├── styles.css
│   ├── app.js
│   ├── manifest.webmanifest
│   ├── sw.js
│   ├── icons/                 # Iconos Apple Touch y PWA (180, 192, 512 px)
│   └── scriptable/
│       └── MicroHabits.js     # Widget nativo iOS vía Scriptable
├── MicroHabits.xcodeproj/     # Proyecto Xcode nativo listo para abrir en macOS
├── project.yml                # Especificación opcional para XcodeGen
├── Shared/                    # Capa compartida SwiftData + AppIntents + UI
├── App/                       # Aplicación principal SwiftUI (iOS 17+)
└── Widget/                    # Extensión nativa WidgetKit interactiva
```

---

## 💻 Compilar la versión nativa en Xcode (macOS)

1. Clona el repositorio:
   ```bash
   git clone https://github.com/illeraslinanalejandro07/MicroHabits.git
   cd MicroHabits
   ```
2. Abre `MicroHabits.xcodeproj` en **Xcode 15.2+** (SDK iOS 17+).
3. En **Signing & Capabilities** de los dos targets (`MicroHabits` y `MicroHabitsWidgetExtension`), selecciona tu **Team** y el App Group `group.com.illeras.microhabits`.
4. Ejecuta el esquema `MicroHabits` en simulador o dispositivo físico.

---

## 📄 Licencia

Distribuido bajo la licencia **MIT**. Consulta el archivo [LICENSE](LICENSE) para más información.
