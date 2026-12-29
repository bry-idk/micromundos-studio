import { FONTS } from '../core/catalogs';
import { icons } from './icons';

function renderFontOptions(): string {
  const groups = new Map<string, typeof FONTS>();
  for (const f of FONTS) {
    if (!groups.has(f.group)) groups.set(f.group, []);
    groups.get(f.group)!.push(f);
  }
  let html = '';
  groups.forEach((items, groupName) => {
    html += `<optgroup label="${groupName}">`;
    for (const f of items) {
      html += `<option value="${f.name}"${f.name === 'Syne' ? ' selected' : ''}>${f.label}</option>`;
    }
    html += '</optgroup>';
  });
  return html;
}

export function renderAppShell(root: HTMLElement): void {
  root.innerHTML = `
  <button type="button" id="btn-exit-full" class="bp-btn primary exit-full-btn" aria-label="Salir de vista completa">[ ${icons.minimize('bp-icon-sm')} EDITAR ]</button>

  <div class="app-shell">
    <div class="ruler-strip" aria-hidden="true"></div>

    <!-- TOP MINT STYLEGUIDE HEADER -->
    <header class="top-header">
      <div class="brand-group">
        <div class="brand-mark" aria-hidden="true">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round">
            <path d="M12 3L21 19H3L12 3z"/>
            <circle cx="12" cy="14.5" r="2.2" fill="currentColor" stroke="none"/>
          </svg>
        </div>
        <div class="brand-title-wrap">
          <span class="brand-title">MICROMUNDOS</span>
          <span class="brand-sub">Mint Styleguide · v3</span>
        </div>
        <div class="status-pill" id="tel-pill" title="Motor gráfico y telemetría en vivo" aria-live="polite">
          <span class="status-dot" id="tel-dot"></span>
          <span id="tel-line">INIT</span>
        </div>
      </div>

      <div class="header-controls">
        <div class="ratio-group hide-mobile" role="group" aria-label="Relación de aspecto">
          <button type="button" class="ratio-btn active" data-ratio="16:9" aria-pressed="true">16:9</button>
          <button type="button" class="ratio-btn" data-ratio="9:16" aria-pressed="false">9:16</button>
          <button type="button" class="ratio-btn" data-ratio="4:5" aria-pressed="false">4:5</button>
          <button type="button" class="ratio-btn" data-ratio="1:1" aria-pressed="false">1:1</button>
          <button type="button" class="ratio-btn" data-ratio="21:9" aria-pressed="false">21:9</button>
        </div>

        <button type="button" id="btn-undo" class="bp-btn icon-only hide-mobile" aria-label="Deshacer" title="Deshacer (Ctrl+Z)" disabled>${icons.undo()}</button>
        <button type="button" id="btn-redo" class="bp-btn icon-only hide-mobile" aria-label="Rehacer" title="Rehacer (Ctrl+Shift+Z)" disabled>${icons.redo()}</button>
        <button type="button" id="btn-surprise" class="bp-btn hide-mobile" title="Combinación creativa aleatoria">${icons.sparkles('bp-icon-sm')} AUTO</button>
        <button type="button" id="btn-theme" class="bp-btn icon-only" aria-label="Cambiar entre modo claro y oscuro" aria-pressed="false" title="Modo claro / oscuro">${icons.moon()}</button>
        <button type="button" id="btn-play" class="bp-btn" aria-label="Reproducir o pausar animación" title="Reproducir / Pausar (Espacio)">${icons.pause('bp-icon-sm')} <span class="hide-xs">PAUSA</span></button>
        <button type="button" id="btn-full" class="bp-btn icon-only" aria-label="Vista completa" title="Vista Completa (H)">${icons.maximize()}</button>
        <button type="button" id="btn-shortcuts" class="bp-btn icon-only hide-mobile" aria-label="Atajos de teclado" title="Atajos de teclado (?)">${icons.keyboard()}</button>
        <button type="button" id="btn-header-export" class="bp-btn primary hide-mobile">[ EXPORT ]</button>
      </div>
    </header>

    <!-- MOBILE QUICK TOOLBAR (organized, scrollable, thumb-friendly) -->
    <nav class="mobile-quickbar show-mobile-only" aria-label="Controles rápidos móviles">
      <div class="ratio-group" role="group" aria-label="Relación de aspecto móvil">
        <button type="button" class="ratio-btn active" data-ratio="16:9" aria-pressed="true">16:9</button>
        <button type="button" class="ratio-btn" data-ratio="9:16" aria-pressed="false">9:16</button>
        <button type="button" class="ratio-btn" data-ratio="4:5" aria-pressed="false">4:5</button>
        <button type="button" class="ratio-btn" data-ratio="1:1" aria-pressed="false">1:1</button>
        <button type="button" class="ratio-btn" data-ratio="21:9" aria-pressed="false">21:9</button>
      </div>
      <div class="mobile-quick-actions">
        <button type="button" id="btn-undo-mob" class="bp-btn mini icon-only" aria-label="Deshacer" disabled>${icons.undo('bp-icon-sm')}</button>
        <button type="button" id="btn-redo-mob" class="bp-btn mini icon-only" aria-label="Rehacer" disabled>${icons.redo('bp-icon-sm')}</button>
        <button type="button" id="btn-surprise-mob" class="bp-btn mini" aria-label="Combinación aleatoria">${icons.sparkles('bp-icon-sm')}</button>
        <button type="button" id="btn-stage-size" class="bp-btn mini" aria-label="Ampliar o reducir vista previa" aria-pressed="false">↕</button>
      </div>
    </nav>

    <!-- MAIN WORKSPACE -->
    <main class="workspace">
      <!-- STAGE -->
      <section class="stage-column" id="stage-column" aria-label="Lienzo de vista previa">
        <div id="stage-mat" class="stage-mat">
          <div class="stage-float-left">
            <button type="button" id="btn-toggle-text" class="bp-btn active-state" aria-pressed="true" title="Mostrar / Ocultar texto (T)">${icons.type('bp-icon-sm')} <span class="btn-text-hide-sm">TEXTO</span></button>
            <button type="button" id="btn-compare" class="bp-btn hide-xs" aria-label="Mantén presionado para ver fondo sin texto" title="Ver fondo sin texto">${icons.eye('bp-icon-sm')} <span class="btn-text-hide-sm">FONDO</span></button>
          </div>

          <div class="stage-float-actions">
            <button type="button" id="btn-guides" class="bp-btn" aria-label="Ciclar guías del lienzo" title="Guías (G)">${icons.grid('bp-icon-sm')} <span id="guides-label" class="btn-text-hide-sm">GUIAS</span></button>
            <button type="button" id="btn-copy-png" class="bp-btn hide-xs" aria-label="Copiar PNG al portapapeles" title="Copiar PNG">${icons.copy('bp-icon-sm')} <span class="btn-text-hide-sm">COPIAR</span></button>
            <button type="button" id="btn-quick-png" class="bp-btn" aria-label="Guardar PNG" title="Guardar PNG (S)">${icons.download('bp-icon-sm')} <span class="btn-text-hide-sm">PNG</span></button>
          </div>

          <div id="canvas-frame" class="canvas-frame">
            <canvas id="gl-canvas" aria-label="Canvas de renderizado WebGPU/WebGL2 con texto arrastrable"></canvas>
            <div id="snap-v" class="snap-line-v" aria-hidden="true"></div>
            <div id="snap-h" class="snap-line-h" aria-hidden="true"></div>
            <div id="safe-guides" class="safe-guides" data-mode="off" aria-hidden="true">
              <div class="safe-cross-v"></div>
              <div class="safe-cross-h"></div>
              <div class="thirds-grid">
                <div class="thirds-v1"></div>
                <div class="thirds-v2"></div>
                <div class="thirds-h1"></div>
                <div class="thirds-h2"></div>
              </div>
              <div id="safe-box" class="safe-box">
                <span id="safe-tag" class="safe-tag">ZONA SEGURA 16:9</span>
              </div>
            </div>
          </div>
        </div>

        <div class="shader-bar">
          <div class="shader-cats">
            <div class="cat-group" id="shader-cats" role="group" aria-label="Categorías de shaders">
              <button type="button" class="cat-btn active" data-cat="all">Todos (18)</button>
              <button type="button" class="cat-btn" data-cat="new">Nuevos (4)</button>
              <button type="button" class="cat-btn" data-cat="smooth">Suaves</button>
              <button type="button" class="cat-btn" data-cat="glass">Cristal</button>
              <button type="button" class="cat-btn" data-cat="retro">Retro</button>
            </div>
            <span class="hint-inline hide-mobile">← / → para cambiar shader</span>
          </div>
          <div id="shader-strip" class="shader-strip" aria-label="Selector rápido de 18 shaders"></div>
        </div>
      </section>

      <!-- CONTROL DECK -->
      <aside class="control-deck" aria-label="Panel de controles">
        <div class="tabs-bar">
          <div class="tabs-connected" role="tablist" aria-label="Secciones del editor">
            <button type="button" role="tab" id="tab-fondo" aria-selected="true" aria-controls="pane-fondo" class="tab-btn active" data-tab="fondo">[ FONDO ]</button>
            <button type="button" role="tab" id="tab-color" aria-selected="false" aria-controls="pane-color" class="tab-btn" data-tab="color">[ COLOR ]</button>
            <button type="button" role="tab" id="tab-texto" aria-selected="false" aria-controls="pane-texto" class="tab-btn" data-tab="texto">[ TEXTO ]</button>
            <button type="button" role="tab" id="tab-exportar" aria-selected="false" aria-controls="pane-exportar" class="tab-btn" data-tab="exportar">[ EXPORT ]</button>
          </div>
        </div>

        <div class="deck-scroll">
          <!-- ================= TAB 1: FONDO ================= -->
          <section id="pane-fondo" role="tabpanel" aria-labelledby="tab-fondo" class="tab-pane active">
            <div class="spec-card" data-card="shader-params">
              <div class="spec-card-header" role="button" tabindex="0" aria-expanded="true">
                <div class="spec-card-title-wrap">
                  ${icons.chevronDown()}
                  <span class="spec-card-title">01 // SHADER</span>
                </div>
                <div class="spec-card-actions">
                  <span id="badge-shader-id" class="spec-card-badge">[ #01 ]</span>
                  <button type="button" class="bp-btn mini btn-reset-card" data-reset="shader" aria-label="Resetear parámetros del shader" title="Resetear">${icons.reset('bp-icon-sm')}</button>
                </div>
              </div>
              <div class="spec-card-body">
                <div class="ctrl-group">
                  <div class="ctrl-row">
                    <label for="ctrl-sharpen" class="ctrl-label">Nitidez Óptica</label>
                    <span id="val-sharpen" class="ctrl-val" data-slider="ctrl-sharpen" title="Doble clic para resetear">0.35</span>
                  </div>
                  <input id="ctrl-sharpen" type="range" min="0" max="1" step="0.02" value="0.35" />
                </div>
                <div class="ctrl-group">
                  <div class="ctrl-row">
                    <label for="ctrl-speed" class="ctrl-label">Velocidad</label>
                    <span id="val-speed" class="ctrl-val" data-slider="ctrl-speed">1.00x</span>
                  </div>
                  <input id="ctrl-speed" type="range" min="0" max="3" step="0.05" value="1.0" />
                </div>
                <div class="ctrl-group">
                  <div class="ctrl-row">
                    <label for="ctrl-scale" class="ctrl-label">Escala / Zoom</label>
                    <span id="val-scale" class="ctrl-val" data-slider="ctrl-scale">1.00</span>
                  </div>
                  <input id="ctrl-scale" type="range" min="0.35" max="3.0" step="0.05" value="1.0" />
                </div>
                <div class="ctrl-group">
                  <div class="ctrl-row">
                    <label for="ctrl-warp" class="ctrl-label">Distorsión / Warp</label>
                    <span id="val-warp" class="ctrl-val" data-slider="ctrl-warp">1.00</span>
                  </div>
                  <input id="ctrl-warp" type="range" min="0" max="2.5" step="0.05" value="1.0" />
                </div>
                <div class="ctrl-group">
                  <div class="ctrl-row">
                    <label for="ctrl-detail" class="ctrl-label">Detalle / Intensidad</label>
                    <span id="val-detail" class="ctrl-val" data-slider="ctrl-detail">0.62</span>
                  </div>
                  <input id="ctrl-detail" type="range" min="0" max="1" step="0.02" value="0.62" />
                </div>
                <div class="ctrl-group">
                  <div class="ctrl-row">
                    <label for="ctrl-seed" class="ctrl-label">Semilla (Seed)</label>
                    <div style="display:flex;gap:4px;align-items:center;">
                      <span id="val-seed" class="ctrl-val" data-slider="ctrl-seed">0.0</span>
                      <button type="button" id="btn-rand-seed" class="bp-btn mini" aria-label="Semilla aleatoria" title="Semilla aleatoria">${icons.shuffle('bp-icon-sm')}</button>
                    </div>
                  </div>
                  <input id="ctrl-seed" type="range" min="-20" max="20" step="0.5" value="0" />
                </div>
              </div>
            </div>

            <div class="spec-card" data-card="post-fx">
              <div class="spec-card-header" role="button" tabindex="0" aria-expanded="true">
                <div class="spec-card-title-wrap">
                  ${icons.chevronDown()}
                  <span class="spec-card-title">02 // POST-FX &amp; GRADE</span>
                </div>
                <div class="spec-card-actions">
                  <span id="badge-hdr-mode" class="spec-card-badge">[ HDR 16F ]</span>
                  <button type="button" class="bp-btn mini btn-reset-card" data-reset="postfx" aria-label="Resetear post-FX" title="Resetear">${icons.reset('bp-icon-sm')}</button>
                </div>
              </div>
              <div class="spec-card-body">
                <div class="ctrl-group">
                  <div class="ctrl-row">
                    <label for="ctrl-bloom" class="ctrl-label">Bloom Dual-Mip</label>
                    <span id="val-bloom" class="ctrl-val" data-slider="ctrl-bloom">0.58</span>
                  </div>
                  <input id="ctrl-bloom" type="range" min="0" max="1.6" step="0.05" value="0.58" />
                </div>
                <div class="two-col stack-xs">
                  <div class="ctrl-group">
                    <div class="ctrl-row"><label for="ctrl-brightness" class="ctrl-label">Brillo</label><span id="val-brightness" class="ctrl-val" data-slider="ctrl-brightness">1.05</span></div>
                    <input id="ctrl-brightness" type="range" min="0.6" max="1.6" step="0.02" value="1.05" />
                  </div>
                  <div class="ctrl-group">
                    <div class="ctrl-row"><label for="ctrl-contrast" class="ctrl-label">Contraste</label><span id="val-contrast" class="ctrl-val" data-slider="ctrl-contrast">1.06</span></div>
                    <input id="ctrl-contrast" type="range" min="0.7" max="1.5" step="0.02" value="1.06" />
                  </div>
                </div>
                <div class="two-col stack-xs">
                  <div class="ctrl-group">
                    <div class="ctrl-row"><label for="ctrl-saturation" class="ctrl-label">Saturación</label><span id="val-saturation" class="ctrl-val" data-slider="ctrl-saturation">1.08</span></div>
                    <input id="ctrl-saturation" type="range" min="0" max="2" step="0.02" value="1.08" />
                  </div>
                  <div class="ctrl-group">
                    <div class="ctrl-row"><label for="ctrl-vignette" class="ctrl-label">Viñeta</label><span id="val-vignette" class="ctrl-val" data-slider="ctrl-vignette">0.24</span></div>
                    <input id="ctrl-vignette" type="range" min="0" max="1" step="0.02" value="0.24" />
                  </div>
                </div>
                <div class="two-col stack-xs">
                  <div class="ctrl-group">
                    <div class="ctrl-row"><label for="ctrl-aberration" class="ctrl-label">Aberración</label><span id="val-aberration" class="ctrl-val" data-slider="ctrl-aberration">0.12</span></div>
                    <input id="ctrl-aberration" type="range" min="0" max="1" step="0.02" value="0.12" />
                  </div>
                  <div class="ctrl-group">
                    <div class="ctrl-row"><label for="ctrl-grain" class="ctrl-label">Grano Film</label><span id="val-grain" class="ctrl-val" data-slider="ctrl-grain">0.04</span></div>
                    <input id="ctrl-grain" type="range" min="0" max="0.4" step="0.01" value="0.04" />
                  </div>
                </div>

                <hr class="dotted-sep" />

                <div>
                  <label class="field-label" for="ctrl-preview-qual">Calidad Vista Previa</label>
                  <select id="ctrl-preview-qual" class="bp-select">
                    <option value="fluido">Fluido (960px — Ideal Móvil)</option>
                    <option value="hidpi">Nítido HiDPI (hasta 1920px)</option>
                    <option value="2k">2K Nativo (2560px)</option>
                  </select>
                </div>

                <label class="toggle-row">
                  <div>
                    <div class="toggle-title">Mezcla Perceptual Lineal</div>
                    <div class="toggle-sub">Degradados más limpios sin tonos grises</div>
                  </div>
                  <input id="ctrl-linear" type="checkbox" checked />
                </label>

                <label class="toggle-row">
                  <div>
                    <div class="toggle-title">Interacción Mouse / Toque</div>
                    <div class="toggle-sub">Ondulación sutil sobre el lienzo</div>
                  </div>
                  <input id="ctrl-mouse" type="checkbox" checked />
                </label>
              </div>
            </div>
          </section>

          <!-- ================= TAB 2: COLOR ================= -->
          <section id="pane-color" role="tabpanel" aria-labelledby="tab-color" class="tab-pane">
            <div class="spec-card" data-card="combos">
              <div class="spec-card-header" role="button" tabindex="0" aria-expanded="true">
                <div class="spec-card-title-wrap">
                  ${icons.chevronDown()}
                  <span class="spec-card-title">03 // COMBOS (8)</span>
                </div>
                <span class="spec-card-badge">[ 1-CLIC ]</span>
              </div>
              <div class="spec-card-body">
                <div id="combo-grid" class="combo-grid"></div>
              </div>
            </div>

            <div class="spec-card" data-card="palettes">
              <div class="spec-card-header" role="button" tabindex="0" aria-expanded="true">
                <div class="spec-card-title-wrap">
                  ${icons.chevronDown()}
                  <span class="spec-card-title">04 // PALETAS &amp; ARMONÍAS</span>
                </div>
                <div class="spec-card-actions">
                  <button type="button" id="btn-rotate-colors" class="bp-btn mini" aria-label="Rotar colores" title="Rotar C1/C2/C3">${icons.reset('bp-icon-sm')}</button>
                  <button type="button" id="btn-invert-colors" class="bp-btn mini" aria-label="Invertir luminancia" title="Invertir luminancia">INV</button>
                </div>
              </div>
              <div class="spec-card-body">
                <div class="four-col">
                  <button type="button" class="bp-btn mini btn-harmony" data-mode="analogous">ANÁL</button>
                  <button type="button" class="bp-btn mini btn-harmony" data-mode="complementary">COMP</button>
                  <button type="button" class="bp-btn mini btn-harmony" data-mode="triadic">TRÍA</button>
                  <button type="button" class="bp-btn mini btn-harmony" data-mode="monochromatic">MONO</button>
                </div>
                <div class="double-sep"></div>
                <div id="palette-grid" class="palette-grid"></div>
              </div>
            </div>

            <div class="spec-card" data-card="color-tokens">
              <div class="spec-card-header" role="button" tabindex="0" aria-expanded="true">
                <div class="spec-card-title-wrap">
                  ${icons.chevronDown()}
                  <span class="spec-card-title">05 // COLOR TOKENS</span>
                </div>
                <span class="spec-card-badge">[ 4 CH ]</span>
              </div>
              <div class="spec-card-body">
                <div class="two-col stack-xs">
                  <label class="color-picker-card">
                    <div><div class="color-label">Base / Fondo</div><div id="hex-bg" class="color-hex">#04120F</div></div>
                    <input id="ctrl-bg" type="color" value="#04120F" aria-label="Color base" />
                  </label>
                  <label class="color-picker-card">
                    <div><div class="color-label">Color 1</div><div id="hex-c1" class="color-hex">#0B5D4B</div></div>
                    <input id="ctrl-c1" type="color" value="#0B5D4B" aria-label="Color 1" />
                  </label>
                  <label class="color-picker-card">
                    <div><div class="color-label">Color 2</div><div id="hex-c2" class="color-hex">#00C49A</div></div>
                    <input id="ctrl-c2" type="color" value="#00C49A" aria-label="Color 2" />
                  </label>
                  <label class="color-picker-card">
                    <div><div class="color-label">Color 3</div><div id="hex-c3" class="color-hex">#7CFFE0</div></div>
                    <input id="ctrl-c3" type="color" value="#7CFFE0" aria-label="Color 3" />
                  </label>
                </div>
              </div>
            </div>

            <div class="spec-card" data-card="saved-presets">
              <div class="spec-card-header" role="button" tabindex="0" aria-expanded="true">
                <div class="spec-card-title-wrap">
                  ${icons.chevronDown()}
                  <span class="spec-card-title">06 // MIS ESTILOS</span>
                </div>
                <div class="spec-card-actions">
                  <button type="button" id="btn-export-json" class="bp-btn mini" aria-label="Exportar estilos en JSON" title="Exportar JSON">${icons.fileJson('bp-icon-sm')}</button>
                  <button type="button" id="btn-import-json" class="bp-btn mini" aria-label="Importar estilos desde JSON" title="Importar JSON">${icons.upload('bp-icon-sm')}</button>
                  <input id="input-import-json" type="file" accept="application/json" style="display:none;" />
                </div>
              </div>
              <div class="spec-card-body">
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <input id="preset-name-input" class="bp-input" style="flex:1;min-width:140px;" type="text" placeholder="[ Nombre del estilo... ]" aria-label="Nombre del estilo" />
                  <button type="button" id="btn-save-preset" class="bp-btn primary">[ + GUARDAR ]</button>
                </div>
                <div id="saved-presets-list" style="display:flex;flex-direction:column;gap:6px;"></div>
              </div>
            </div>
          </section>

          <!-- ================= TAB 3: TEXTO ================= -->
          <section id="pane-texto" role="tabpanel" aria-labelledby="tab-texto" class="tab-pane">
            <div class="spec-card" data-card="text-content">
              <div class="spec-card-header" role="button" tabindex="0" aria-expanded="true">
                <div class="spec-card-title-wrap">
                  ${icons.chevronDown()}
                  <span class="spec-card-title">07 // CONTENIDO</span>
                </div>
                <span class="spec-card-badge">[ DRAG ]</span>
              </div>
              <div class="spec-card-body">
                <div class="two-col stack-xs">
                  <label class="toggle-row">
                    <div class="toggle-title">Texto GPU</div>
                    <input id="txt-enabled" type="checkbox" checked />
                  </label>
                  <label class="toggle-row">
                    <div class="toggle-title">Mayúsculas</div>
                    <input id="txt-upper" type="checkbox" />
                  </label>
                </div>

                <div>
                  <div class="field-head">
                    <label class="field-label" for="txt-kicker">Etiqueta Superior (Kicker)</label>
                    <label style="display:inline-flex;align-items:center;gap:5px;font-size:10px;color:var(--text-secondary);font-weight:700;">
                      <input id="txt-kicker-on" type="checkbox" checked style="width:16px;height:16px;" /> ver
                    </label>
                  </div>
                  <input id="txt-kicker" class="bp-input" type="text" value="STYLEGUIDE // V3" placeholder="[ Etiqueta superior... ]" />
                </div>

                <div>
                  <div class="field-head">
                    <label class="field-label" for="txt-title">Título Principal (Multilínea)</label>
                    <label style="display:inline-flex;align-items:center;gap:5px;font-size:10px;color:var(--text-secondary);font-weight:700;">
                      <input id="txt-title-on" type="checkbox" checked style="width:16px;height:16px;" /> ver
                    </label>
                  </div>
                  <textarea id="txt-title" class="bp-textarea" rows="2" placeholder="[ Escribe tu título... ]">MINT
STUDIO</textarea>
                </div>

                <div>
                  <div class="field-head">
                    <label class="field-label" for="txt-sub">Subtítulo</label>
                    <label style="display:inline-flex;align-items:center;gap:5px;font-size:10px;color:var(--text-secondary);font-weight:700;">
                      <input id="txt-sub-on" type="checkbox" checked style="width:16px;height:16px;" /> ver
                    </label>
                  </div>
                  <input id="txt-sub" class="bp-input" type="text" value="MOTOR DUAL WEBGPU + GL2" placeholder="[ Subtítulo opcional... ]" />
                </div>
              </div>
            </div>

            <div class="spec-card" data-card="text-shaders">
              <div class="spec-card-header" role="button" tabindex="0" aria-expanded="true">
                <div class="spec-card-title-wrap">
                  ${icons.chevronDown()}
                  <span class="spec-card-title">08 // SHADER TEXTO (10)</span>
                </div>
                <span class="spec-card-badge">[ GPU ]</span>
              </div>
              <div class="spec-card-body">
                <div id="text-shader-chips" class="chip-wrap"></div>
                <div class="two-col stack-xs">
                  <div class="ctrl-group">
                    <div class="ctrl-row"><label for="txt-intensity" class="ctrl-label">Intensidad</label><span id="val-txt-intensity" class="ctrl-val" data-slider="txt-intensity">0.85</span></div>
                    <input id="txt-intensity" type="range" min="0.1" max="1.5" step="0.05" value="0.85" />
                  </div>
                  <div class="ctrl-group">
                    <div class="ctrl-row"><label for="txt-anim-speed" class="ctrl-label">Vel. Efecto</label><span id="val-txt-anim" class="ctrl-val" data-slider="txt-anim-speed">1.00x</span></div>
                    <input id="txt-anim-speed" type="range" min="0" max="3" step="0.05" value="1.0" />
                  </div>
                </div>
              </div>
            </div>

            <div class="spec-card" data-card="text-typo">
              <div class="spec-card-header" role="button" tabindex="0" aria-expanded="true">
                <div class="spec-card-title-wrap">
                  ${icons.chevronDown()}
                  <span class="spec-card-title">09 // TIPOGRAFÍA (21)</span>
                </div>
                <div class="spec-card-actions">
                  <button type="button" id="btn-center-text" class="bp-btn mini">[ CEN ]</button>
                  <button type="button" class="bp-btn mini btn-reset-card" data-reset="text" aria-label="Resetear tipografía" title="Resetear">${icons.reset('bp-icon-sm')}</button>
                </div>
              </div>
              <div class="spec-card-body">
                <div>
                  <div class="field-head">
                    <label class="field-label" for="txt-font">Familia Tipográfica</label>
                    <span id="font-status" class="font-status">cargando...</span>
                  </div>
                  <select id="txt-font" class="bp-select">${renderFontOptions()}</select>
                </div>
                <div id="font-preview-box" class="font-preview-box" style="font-family:'Syne',sans-serif;">MINT STUDIO 01</div>

                <div class="two-col stack-xs">
                  <label class="color-picker-card">
                    <div><div class="color-label">Color Texto</div><div id="hex-txt" class="color-hex">#F2FCF8</div></div>
                    <input id="txt-color" type="color" value="#F2FCF8" aria-label="Color del texto" />
                  </label>
                  <label class="color-picker-card">
                    <div><div class="color-label">Acento GPU</div><div id="hex-txt-accent" class="color-hex">#2AF5C5</div></div>
                    <input id="txt-accent" type="color" value="#2AF5C5" aria-label="Color de acento" />
                  </label>
                </div>

                <div class="three-col" role="group" aria-label="Alineación del texto">
                  <button type="button" class="bp-btn align-btn" data-align="left">[ IZQ ]</button>
                  <button type="button" class="bp-btn align-btn primary" data-align="center">[ CEN ]</button>
                  <button type="button" class="bp-btn align-btn" data-align="right">[ DER ]</button>
                </div>

                <div class="two-col stack-xs">
                  <div class="ctrl-group">
                    <div class="ctrl-row"><label for="txt-size" class="ctrl-label">Tamaño</label><span id="val-txt-size" class="ctrl-val" data-slider="txt-size">1.00</span></div>
                    <input id="txt-size" type="range" min="0.4" max="2.2" step="0.05" value="1.0" />
                  </div>
                  <div class="ctrl-group">
                    <div class="ctrl-row"><label for="txt-sec-scale" class="ctrl-label">Esc. Kicker/Sub</label><span id="val-txt-sec" class="ctrl-val" data-slider="txt-sec-scale">1.00</span></div>
                    <input id="txt-sec-scale" type="range" min="0.6" max="1.8" step="0.05" value="1.0" />
                  </div>
                </div>
                <div class="two-col stack-xs">
                  <div class="ctrl-group">
                    <div class="ctrl-row"><label for="txt-tracking" class="ctrl-label">Tracking</label><span id="val-txt-tracking" class="ctrl-val" data-slider="txt-tracking">0.04</span></div>
                    <input id="txt-tracking" type="range" min="-0.04" max="0.35" step="0.01" value="0.04" />
                  </div>
                  <div class="ctrl-group">
                    <div class="ctrl-row"><label for="txt-lh" class="ctrl-label">Interlineado</label><span id="val-txt-lh" class="ctrl-val" data-slider="txt-lh">1.05</span></div>
                    <input id="txt-lh" type="range" min="0.82" max="1.65" step="0.05" value="1.05" />
                  </div>
                </div>
                <div class="two-col stack-xs">
                  <div class="ctrl-group">
                    <div class="ctrl-row"><label for="txt-gap" class="ctrl-label">Gap Bloques</label><span id="val-txt-gap" class="ctrl-val" data-slider="txt-gap">0.90</span></div>
                    <input id="txt-gap" type="range" min="0.2" max="2.4" step="0.05" value="0.9" />
                  </div>
                  <div class="ctrl-group">
                    <div class="ctrl-row"><label for="txt-max-w" class="ctrl-label">Ancho Máx</label><span id="val-txt-maxw" class="ctrl-val" data-slider="txt-max-w">88%</span></div>
                    <input id="txt-max-w" type="range" min="35" max="96" step="1" value="88" />
                  </div>
                </div>
                <div class="ctrl-group">
                  <div class="ctrl-row"><label for="txt-rotation" class="ctrl-label">Rotación</label><span id="val-txt-rot" class="ctrl-val" data-slider="txt-rotation">0°</span></div>
                  <input id="txt-rotation" type="range" min="-45" max="45" step="1" value="0" />
                </div>
                <div class="two-col stack-xs">
                  <div class="ctrl-group">
                    <div class="ctrl-row"><label for="txt-pos-x" class="ctrl-label">Pos X</label><span id="val-pos-x" class="ctrl-val" data-slider="txt-pos-x">50%</span></div>
                    <input id="txt-pos-x" type="range" min="0.08" max="0.92" step="0.01" value="0.5" />
                  </div>
                  <div class="ctrl-group">
                    <div class="ctrl-row"><label for="txt-pos-y" class="ctrl-label">Pos Y</label><span id="val-pos-y" class="ctrl-val" data-slider="txt-pos-y">50%</span></div>
                    <input id="txt-pos-y" type="range" min="0.08" max="0.92" step="0.01" value="0.5" />
                  </div>
                </div>
              </div>
            </div>

            <div class="spec-card" data-card="text-shadow">
              <div class="spec-card-header" role="button" tabindex="0" aria-expanded="true">
                <div class="spec-card-title-wrap">
                  ${icons.chevronDown()}
                  <span class="spec-card-title">10 // SOMBRA &amp; CRISTAL</span>
                </div>
                <span class="spec-card-badge">[ 13-TAP ]</span>
              </div>
              <div class="spec-card-body">
                <div class="two-col stack-xs">
                  <div>
                    <label class="field-label" for="txt-shadow-mode">Modo Sombra</label>
                    <select id="txt-shadow-mode" class="bp-select">
                      <option value="1" selected>Contacto Nítido</option>
                      <option value="2">Cinemática</option>
                      <option value="3">Editorial Hard</option>
                      <option value="4">Glow Óptico</option>
                      <option value="0">Sin Sombra</option>
                    </select>
                  </div>
                  <div>
                    <span class="field-label">Color Sombra</span>
                    <label class="color-picker-card">
                      <span id="hex-sh" class="color-hex">#04120F</span>
                      <input id="txt-sh-color" type="color" value="#04120F" aria-label="Color de sombra" />
                    </label>
                  </div>
                </div>
                <div class="two-col stack-xs">
                  <div class="ctrl-group">
                    <div class="ctrl-row"><label for="txt-sh-blur" class="ctrl-label">Blur</label><span id="val-sh-blur" class="ctrl-val" data-slider="txt-sh-blur">0.45</span></div>
                    <input id="txt-sh-blur" type="range" min="0.1" max="1.8" step="0.05" value="0.45" />
                  </div>
                  <div class="ctrl-group">
                    <div class="ctrl-row"><label for="txt-sh-op" class="ctrl-label">Opacidad</label><span id="val-sh-op" class="ctrl-val" data-slider="txt-sh-op">75%</span></div>
                    <input id="txt-sh-op" type="range" min="0" max="1" step="0.05" value="0.75" />
                  </div>
                </div>
                <div class="two-col stack-xs">
                  <div class="ctrl-group">
                    <div class="ctrl-row"><label for="txt-sh-angle" class="ctrl-label">Ángulo</label><span id="val-sh-angle" class="ctrl-val" data-slider="txt-sh-angle">90°</span></div>
                    <input id="txt-sh-angle" type="range" min="0" max="360" step="5" value="90" />
                  </div>
                  <div class="ctrl-group">
                    <div class="ctrl-row"><label for="txt-sh-dist" class="ctrl-label">Distancia</label><span id="val-sh-dist" class="ctrl-val" data-slider="txt-sh-dist">0.009</span></div>
                    <input id="txt-sh-dist" type="range" min="0" max="0.04" step="0.001" value="0.009" />
                  </div>
                </div>

                <hr class="dotted-sep" />

                <div>
                  <label class="field-label" for="txt-protect-mode">Protección de Fondo</label>
                  <select id="txt-protect-mode" class="bp-select">
                    <option value="1" selected>Halo Óptico</option>
                    <option value="2">Cristal Esmerilado Real</option>
                    <option value="3">Contorno + Sombra</option>
                    <option value="0">Sin Protección</option>
                  </select>
                </div>
                <div class="ctrl-group">
                  <div class="ctrl-row"><label for="txt-protect-amt" class="ctrl-label">Intensidad</label><span id="val-txt-protect" class="ctrl-val" data-slider="txt-protect-amt">55%</span></div>
                  <input id="txt-protect-amt" type="range" min="0" max="1" step="0.02" value="0.55" />
                </div>
                <div class="two-col stack-xs">
                  <div class="ctrl-group">
                    <div class="ctrl-row"><label for="txt-glass-rad" class="ctrl-label">Radio Glass</label><span id="val-glass-rad" class="ctrl-val" data-slider="txt-glass-rad">0.028</span></div>
                    <input id="txt-glass-rad" type="range" min="0.004" max="0.08" step="0.002" value="0.028" />
                  </div>
                  <div class="ctrl-group">
                    <div class="ctrl-row"><label for="txt-glass-op" class="ctrl-label">Tinte Glass</label><span id="val-glass-op" class="ctrl-val" data-slider="txt-glass-op">52%</span></div>
                    <input id="txt-glass-op" type="range" min="0" max="1" step="0.02" value="0.52" />
                  </div>
                </div>
              </div>
            </div>
          </section>

          <!-- ================= TAB 4: EXPORT ================= -->
          <section id="pane-exportar" role="tabpanel" aria-labelledby="tab-exportar" class="tab-pane">
            <div class="spec-card" data-card="export-png">
              <div class="spec-card-header" role="button" tabindex="0" aria-expanded="true">
                <div class="spec-card-title-wrap">
                  ${icons.chevronDown()}
                  <span class="spec-card-title">11 // EXPORTACIÓN</span>
                </div>
                <span class="spec-card-badge">[ 2K / 4K ]</span>
              </div>
              <div class="spec-card-body">
                <div class="export-spec-box">
                  <div class="color-label">RESOLUCIÓN DE SALIDA</div>
                  <div id="export-res-display" class="export-res-big">2560 × 1440 PX</div>
                  <div id="export-ratio-desc" class="export-res-sub">16:9 Horizontal • YouTube / Web</div>
                </div>

                <div class="ratio-group" style="display:grid;grid-template-columns:repeat(5,1fr);" aria-label="Relación de aspecto en exportar">
                  <button type="button" class="ratio-btn active" data-ratio="16:9" aria-pressed="true">16:9</button>
                  <button type="button" class="ratio-btn" data-ratio="9:16" aria-pressed="false">9:16</button>
                  <button type="button" class="ratio-btn" data-ratio="4:5" aria-pressed="false">4:5</button>
                  <button type="button" class="ratio-btn" data-ratio="1:1" aria-pressed="false">1:1</button>
                  <button type="button" class="ratio-btn" data-ratio="21:9" aria-pressed="false">21:9</button>
                </div>

                <div>
                  <label class="field-label" for="exp-res-mode">Calidad de Salida</label>
                  <select id="exp-res-mode" class="bp-select">
                    <option value="1080p">1080p Rápido (Ligero)</option>
                    <option value="2k" selected>2K Real (Máxima Nitidez)</option>
                    <option value="4k">4K Experimental (Alto uso VRAM)</option>
                  </select>
                </div>

                <button type="button" id="btn-png-full" class="bp-btn primary lg">[ ${icons.download('bp-icon-sm')} GUARDAR PNG ]</button>
                <div class="two-col stack-xs">
                  <button type="button" id="btn-png-alpha" class="bp-btn">${icons.layers('bp-icon-sm')} SOLO TEXTO <span style="text-transform:none;">α</span></button>
                  <button type="button" id="btn-png-bg" class="bp-btn">${icons.eyeOff('bp-icon-sm')} SOLO FONDO</button>
                </div>
                <button type="button" id="btn-copy-png-tab" class="bp-btn lg">${icons.copy('bp-icon-sm')} COPIAR PNG</button>

                <div class="double-sep"></div>

                <div class="two-col stack-xs">
                  <div>
                    <label class="field-label" for="exp-duration">Duración</label>
                    <select id="exp-duration" class="bp-select">
                      <option value="3">3 s</option>
                      <option value="5">5 s</option>
                      <option value="8" selected>8 s</option>
                      <option value="10">10 s</option>
                      <option value="15">15 s</option>
                    </select>
                  </div>
                  <div>
                    <label class="field-label" for="exp-fps">FPS</label>
                    <select id="exp-fps" class="bp-select">
                      <option value="30">30 FPS</option>
                      <option value="60" selected>60 FPS</option>
                    </select>
                  </div>
                </div>

                <div class="two-col stack-xs">
                  <div>
                    <label class="field-label" for="exp-bitrate">Bitrate</label>
                    <select id="exp-bitrate" class="bp-select">
                      <option value="12000000">12 Mbps</option>
                      <option value="24000000" selected>24 Mbps</option>
                      <option value="40000000">40 Mbps</option>
                    </select>
                  </div>
                  <div>
                    <label class="field-label" for="exp-codec">Formato</label>
                    <select id="exp-codec" class="bp-select"></select>
                  </div>
                </div>

                <div class="ctrl-row">
                  <span class="hint-inline">Tamaño estimado</span>
                  <span id="exp-est-size" class="mini-stat">~24.0 MB</span>
                </div>

                <label class="toggle-row">
                  <div>
                    <div class="toggle-title">Incluir Texto en Video</div>
                    <div class="toggle-sub">Desactiva para grabar solo el fondo</div>
                  </div>
                  <input id="exp-include-text" type="checkbox" checked />
                </label>

                <label class="toggle-row">
                  <div>
                    <div class="toggle-title">Bucle Suave</div>
                    <div class="toggle-sub">Oscilación continua sin cortes</div>
                  </div>
                  <input id="exp-loop" type="checkbox" checked />
                </label>

                <button type="button" id="btn-record-video" class="bp-btn primary lg">[ ${icons.video('bp-icon-sm')} GRABAR VIDEO ]</button>
              </div>
            </div>

            <div class="spec-card" data-card="engine-diag">
              <div class="spec-card-header" role="button" tabindex="0" aria-expanded="true">
                <div class="spec-card-title-wrap">
                  ${icons.chevronDown()}
                  <span class="spec-card-title">12 // MOTOR (VGPU)</span>
                </div>
                <span class="spec-card-badge">[ DUAL ]</span>
              </div>
              <div class="spec-card-body">
                <div class="engine-badge-box">
                  <span>Backend activo</span>
                  <strong id="engine-active-label" style="color:var(--primary);">DETECTANDO...</strong>
                </div>
                <div>
                  <label class="field-label" for="ctrl-engine-pref">Preferencia de Motor</label>
                  <select id="ctrl-engine-pref" class="bp-select">
                    <option value="auto" selected>Auto (WebGPU con vgpu → WebGL2)</option>
                    <option value="webgl2">Forzar WebGL2 (GLSL ES 3.00)</option>
                  </select>
                </div>
                <div class="hint-inline">vgpu 0.7.1 + WGSL tipado. Fallback automático si WebGPU no está activo.</div>
              </div>
            </div>
          </section>
        </div>
      </aside>
    </main>
  </div>

  <!-- SYSTEM ALERT MODAL -->
  <div id="alert-modal" class="alert-backdrop" role="dialog" aria-modal="true" aria-labelledby="alert-title">
    <div class="system-alert-box">
      <div class="system-alert-head">
        <span id="alert-title">SYSTEM ALERT</span>
        <button type="button" id="btn-alert-close" class="alert-close-btn" aria-label="Cerrar alerta">✕</button>
      </div>
      <div class="system-alert-body">
        <div class="alert-msg-row">
          <svg class="warn-icon" viewBox="0 0 36 36" fill="none" aria-hidden="true">
            <path d="M18 4L33 30H3L18 4Z" fill="#FFD13B" stroke="#0F2E28" stroke-width="2.5" stroke-linejoin="round"/>
            <rect x="16.5" y="13" width="3" height="9" fill="#0F2E28"/>
            <rect x="16.5" y="24" width="3" height="3" fill="#0F2E28"/>
          </svg>
          <div style="flex:1;min-width:0;">
            <div id="alert-msg" style="font-weight:800;font-size:12px;margin-bottom:4px;">Mensaje del sistema</div>
            <div id="alert-sub" class="alert-log">Detalles técnicos</div>
          </div>
        </div>
        <div id="alert-progress-wrap" style="display:none;flex-direction:column;gap:6px;">
          <div class="ctrl-row">
            <span id="rec-time-text" class="ctrl-val">00:00.0 / 00:08.0</span>
            <span id="rec-pct-text" class="ctrl-val">0%</span>
          </div>
          <div class="progress-track"><div id="rec-progress-bar" class="progress-fill"></div></div>
        </div>
        <div id="alert-actions" class="two-col" style="display:none;">
          <button type="button" id="btn-stop-rec" class="bp-btn primary">[ DETENER ]</button>
          <button type="button" id="btn-cancel-rec" class="bp-btn danger">[ CANCELAR ]</button>
        </div>
      </div>
    </div>
  </div>

  <!-- SHORTCUTS MODAL -->
  <div id="shortcuts-modal" class="alert-backdrop" role="dialog" aria-modal="true" aria-labelledby="shortcuts-title">
    <div class="system-alert-box">
      <div class="system-alert-head">
        <span id="shortcuts-title">ATAJOS DE TECLADO</span>
        <button type="button" id="btn-shortcuts-close" class="alert-close-btn" aria-label="Cerrar atajos">✕</button>
      </div>
      <div class="system-alert-body">
        <div class="shortcut-grid">
          <span class="kbd">ESPACIO</span><span>Reproducir / Pausar animación</span>
          <span class="kbd">← / →</span><span>Cambiar shader anterior / siguiente</span>
          <span class="kbd">T</span><span>Mostrar / Ocultar texto</span>
          <span class="kbd">G</span><span>Ciclar guías (Segura / Tercios / Centro)</span>
          <span class="kbd">H</span><span>Vista completa</span>
          <span class="kbd">R</span><span>Centrar texto en el lienzo</span>
          <span class="kbd">S</span><span>Guardar PNG</span>
          <span class="kbd">Ctrl+Z</span><span>Deshacer cambio</span>
          <span class="kbd">Ctrl+⇧+Z</span><span>Rehacer cambio</span>
          <span class="kbd">?</span><span>Abrir esta ayuda</span>
        </div>
        <div class="hint-inline">Tip: doble clic en el valor de cualquier slider para resetearlo.</div>
      </div>
    </div>
  </div>

  <!-- TOAST -->
  <div id="bp-toast" class="bp-toast" role="status" aria-live="polite">
    <span class="status-dot webgpu" aria-hidden="true"></span>
    <span id="bp-toast-text">Listo</span>
  </div>
  `;
}
