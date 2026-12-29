# MICROMUNDOS STUDIO v3 — Cyan Blueprint Edition

Estudio creativo de **fondos procedurales dinámicos y tipografía GPU 3D** con estética **Cyan Blueprint**, impulsado por una arquitectura **motor dual** con **`vgpu` (WebGPU + WGSL tipado)** y fallback automático a **WebGL2 (GLSL ES 3.00)**.

🚀 **Demo en vivo:** [https://bry-idk.github.io/micromundos-studio/](https://bry-idk.github.io/micromundos-studio/)

![Stack](https://img.shields.io/badge/Vite-6-00F0FF?style=flat-square&logo=vite&logoColor=030A0E)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-00B8D9?style=flat-square&logo=typescript&logoColor=030A0E)
![vgpu](https://img.shields.io/badge/vgpu-0.7.1%20WebGPU-5EEAD4?style=flat-square)
![Fallback](https://img.shields.io/badge/Fallback-WebGL2%20GLSL%203.00-184A5E?style=flat-square)

---

## Características Principales

### Motor Dual (`vgpu` + WebGL2)
- **Motor Primario (`VgpuEngine`):** WebGPU nativo mediante **`vgpu@0.7.1`** y módulos **`.wgsl`** importados y reflejados con `@vgpu/wgsl`.
- **Fallback Automático (`WebGL2Engine`):** GLSL ES 3.00 optimizado (sin UBOs, seguro para ANGLE/D3D11/Brave) con **paridad visual completa**.
- **Pipeline HDR Dual-Mip Bloom:** `rgba16float` (con fallback `rgba8unorm`) y desenfoque en dos escalas (1/2 + 1/4 res).
- **Cristal Esmerilado Real:** Pase de desenfoque de fondo dedicado cuando `protectMode = Cristal Esmerilado Real` está activo.
- **Independencia de Resolución:** Efectos pixel-based (`dither`, `grain`, `risografía`, `glitch CRT`, contorno) normalizados respecto a `1080p` para que la vista previa fluida coincida con el export 2K/4K.
- **Render Inteligente en Pausa:** Uso mínimo de GPU cuando la animación está en pausa.

### 18 Shaders de Fondo (14 clásicos + 4 nuevos)
- `01 Caustics` · `02 Clean` · `03 Grain` · `04 Dither` · `05 Halftone` · `06 Smoke`
- `07 Ribbed Glass` · `08 Silk` · `09 Pixel` · `10 Liquid Metal` · `11 Thread` · `12 Contour`
- `13 Prism` · `14 Aurora Glass`
- **Nuevos:** `15 Mesh Glow` · `16 Nebula` · `17 Cyber Grid` · `18 Chrome Fluid`
- Control de **Semilla Espacial**, **Mezcla Perceptual Lineal**, **Contraste**, **Saturación**, **Viñeta**, **Aberración** y **Grano Film**.

### Tipografía GPU 3D Avanzada
- **10 Shaders de Texto:** Editorial Pro, Cromo 3D, Cristal 3D, Holo Prisma, Extrusión 3D, Metal Fundido, Neón Gas, Dispersión RGB, Risografía y Glitch CRT.
- **21 Fuentes curadas** con previsualización en vivo y estado de carga.
- **Capas y Geometría:** Toggles individuales para Kicker/Título/Subtítulo, mayúsculas, escala secundaria, gap, auto-wrap por ancho máximo, rotación (`-45°` a `+45°`), velocidad independiente y arrastre directo con snap magnético al centro.
- **Sombra & Protección:** Ángulo, distancia, blur, opacidad y **color de sombra**, más radio y tinte del cristal esmerilado.

### Color, Presets & Flujo de Trabajo
- **8 Combos de fábrica** de 1 clic + botón **`AUTO` (Surprise Me)**.
- **Generador de armonías:** Análoga, Complementaria, Triádica y Monocromática + rotar colores / invertir luminancia.
- **Mis Estilos:** Guardado completo en `localStorage` + **exportación e importación en JSON**.
- **Historial Undo / Redo** (`Ctrl+Z` / `Ctrl+Shift+Z`, hasta 30 estados).
- **Secciones colapsables**, doble clic en valores de slider para resetear y 5 ratios (`16:9`, `9:16`, `4:5`, `1:1`, `21:9`).

### Exportación Profesional
- **PNG Completo** (`1080p`, `2K`, `4K experimental`)
- **PNG Solo Texto (α transparente)** para CapCut, Premiere, After Effects o Figma
- **PNG Solo Fondo**
- **Copiar PNG al portapapeles**
- **Grabación de Video (`MediaRecorder`)** con selector de formato soportado (`WebM VP9`, `VP8`, `MP4`), tamaño estimado y limpieza automática de tracks.

---

## Atajos de Teclado

| Tecla | Acción |
| :--- | :--- |
| `Espacio` | Reproducir / Pausar |
| `←` / `→` | Shader anterior / siguiente |
| `T` | Mostrar / Ocultar texto |
| `G` | Ciclar guías (Off / Segura / Tercios / Centro) |
| `H` | Vista completa |
| `R` | Centrar texto |
| `S` | Guardar PNG |
| `Ctrl+Z` / `Ctrl+Shift+Z` | Deshacer / Rehacer |
| `?` | Abrir modal de atajos |

---

## Desarrollo Local

```bash
npm install
npm run dev
```

### Scripts útiles
```bash
npm run build        # Type-check + build de producción en dist/
npm run preview      # Previsualizar dist/
npm run typecheck    # Validar TypeScript estricto
npm run vgpu:doctor  # Diagnóstico WebGPU / Dawn en el sistema
```

---

## Estructura del Proyecto

```text
├── src/
│   ├── core/          # Estado, Undo/Redo, catálogos, color, presets, rasterizador 2D, exportador
│   ├── engine/        # RenderEngine dual (VgpuEngine + WebGL2Engine fallback)
│   ├── shaders/
│   │   ├── wgsl/      # Shaders WGSL modulares para vgpu
│   │   └── glsl/      # Shaders GLSL ES 3.00 para fallback WebGL2
│   ├── styles/        # Tokens Cyan Blueprint, layout responsivo y componentes
│   ├── ui/            # Shell HTML, íconos Lucide y modales
│   └── main.ts        # Controlador principal y loop con render idle
└── legacy/
    └── micromundos_v2_estable.html   # Respaldo de la versión monolítica v2
```

## Licencia
MIT
