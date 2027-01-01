import {
  AfterViewInit,
  Directive,
  ElementRef,
  NgZone,
  OnDestroy,
  effect,
  inject,
  input,
} from '@angular/core';
import rough from 'roughjs';

/**
 * How the pencil outline is drawn.
 * - `rect`      — a rough rectangle (default for boxes and buttons)
 * - `underline` — a single rough line along the bottom edge (tabs, section rules)
 * - `top`       — a single rough line along the top edge (footers, section rules)
 * - `right`     — a single rough line along the right edge (side panels)
 * - `circle`    — a rough ellipse (pills, avatars, badges)
 * - `none`      — nothing (lets a mode be switched off conditionally)
 * - `auto`      — `circle` when the host is fully rounded, otherwise `rect`
 */
export type SketchBorderMode = 'rect' | 'underline' | 'top' | 'right' | 'circle' | 'none' | 'auto';

/** Elements that cannot contain an <svg>; the outline is drawn into their parent instead. */
const REPLACED_ELEMENTS = new Set(['INPUT', 'SELECT', 'TEXTAREA', 'IMG', 'VIDEO', 'CANVAS', 'BR', 'HR']);

/**
 * Every live sketch shares one MutationObserver so theme changes redraw all
 * outlines in a single pass instead of one observer per element.
 */
const liveSketches = new Set<SketchBorderDirective>();
let themeObserver: MutationObserver | null = null;

function watchTheme(directive: SketchBorderDirective): void {
  liveSketches.add(directive);
  if (themeObserver || typeof MutationObserver === 'undefined' || typeof document === 'undefined') return;

  themeObserver = new MutationObserver(() => {
    for (const sketch of liveSketches) sketch.requestDraw();
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class', 'data-palette', 'data-ui-font', 'data-editor-font', 'data-radius'],
  });
}

/**
 * Draws a hand-sketched pencil border over its host with rough.js.
 *
 * The CSS border of the host is made transparent, so the sketch becomes the
 * visible outline. Strokes use `--sketch-stroke` when set, otherwise the host's
 * current text colour (graphite by default). Lines are redrawn whenever the
 * host resizes, the window resizes, or the theme attributes change.
 */
@Directive({
  selector: '[appSketchBorder]',
  standalone: true,
})
export class SketchBorderDirective implements AfterViewInit, OnDestroy {
  /** Outline style; defaults to `auto` so round hosts get a rough circle. */
  readonly mode = input<SketchBorderMode | ''>('auto', { alias: 'appSketchBorder' });
  /** Thickness of the pencil stroke in px. */
  readonly strokeWidth = input(1.5, { alias: 'sketchStrokeWidth' });
  /** 0 = ruler straight, ~1 = relaxed hand, 2+ = very loose. */
  readonly roughness = input(1.1, { alias: 'sketchRoughness' });

  private readonly _host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly _zone = inject(NgZone);

  private readonly _seed = Math.floor(Math.random() * 2 ** 31);
  private _svg: SVGSVGElement | null = null;
  private _container: HTMLElement | null = null;
  private _inline = true;
  private _resizeObserver: ResizeObserver | null = null;
  private _frame = 0;

  private readonly _onWindowResize = () => this.requestDraw();

  constructor() {
    // Inputs may change at runtime (e.g. a tab becoming active); redraw on change.
    effect(() => {
      this.mode();
      this.strokeWidth();
      this.roughness();
      this.requestDraw();
    });

    watchTheme(this);
  }

  ngAfterViewInit(): void {
    if (typeof document === 'undefined') return;

    const host = this._host.nativeElement;
    const replaced = REPLACED_ELEMENTS.has(host.tagName);

    this._inline = !replaced;
    this._container = replaced ? host.parentElement : host;

    if (!this._container) {
      // Nowhere to draw (e.g. a bare <input> at the root): keep a CSS fallback.
      host.classList.add('sketch-fallback');
      return;
    }

    if (getComputedStyle(this._container).position === 'static') {
      this._container.style.position = 'relative';
    }

    // The CSS border steps aside; the pencil stroke is the border now.
    host.style.borderColor = 'transparent';
    host.style.boxShadow = 'none';

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = [
      'position: absolute',
      'inset: 0',
      'width: 100%',
      'height: 100%',
      'overflow: visible',
      'pointer-events: none',
      'z-index: 1',
    ].join(';');
    this._svg = svg;
    this._container.appendChild(svg);

    if (typeof ResizeObserver !== 'undefined') {
      this._resizeObserver = new ResizeObserver(() => this.requestDraw());
      this._resizeObserver.observe(host);
      if (!this._inline) this._resizeObserver.observe(this._container);
    }

    this._zone.runOutsideAngular(() => window.addEventListener('resize', this._onWindowResize));
    this.requestDraw();
  }

  ngOnDestroy(): void {
    liveSketches.delete(this);
    this._resizeObserver?.disconnect();
    this._resizeObserver = null;
    window.removeEventListener('resize', this._onWindowResize);
    if (this._frame) cancelAnimationFrame(this._frame);
    this._svg?.remove();
    this._svg = null;
  }

  /** Coalesces redraw requests into one frame. */
  requestDraw(): void {
    if (!this._svg || this._frame) return;

    if (typeof requestAnimationFrame !== 'function') {
      this._render();
      return;
    }
    this._frame = requestAnimationFrame(() => {
      this._frame = 0;
      this._render();
    });
  }

  private _render(): void {
    const host = this._host.nativeElement;
    const svg = this._svg;
    const container = this._container;
    if (!svg || !container) return;

    const hostRect = host.getBoundingClientRect();
    let width = hostRect.width;
    let height = hostRect.height;
    let left = 0;
    let top = 0;

    if (this._inline) {
      width = host.clientWidth;
      height = host.clientHeight;
    } else {
      const containerRect = container.getBoundingClientRect();
      left = hostRect.left - containerRect.left - container.clientLeft + container.scrollLeft;
      top = hostRect.top - containerRect.top - container.clientTop + container.scrollTop;
    }

    // Hidden or not laid out yet (also covers jsdom, where rects are zero).
    if (width < 4 || height < 4) {
      svg.replaceChildren();
      return;
    }

    svg.style.left = `${left}px`;
    svg.style.top = `${top}px`;
    svg.style.width = `${width}px`;
    svg.style.height = `${height}px`;
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.replaceChildren();

    const computed = getComputedStyle(host);
    const stroke = computed.getPropertyValue('--sketch-stroke').trim() || computed.color;
    const strokeWidth = Math.max(0.6, this.strokeWidth());
    const inset = strokeWidth / 2 + 1;

    const options = {
      roughness: this.roughness(),
      bowing: 0.9,
      stroke,
      strokeWidth,
      seed: this._seed,
    };

    // A bare attribute binds '' — treat that like the default `auto`.
    let mode = this.mode() || 'auto';
    if (mode === 'auto') {
      const radius = Number.parseFloat(computed.borderTopLeftRadius) || 0;
      mode = radius >= Math.min(width, height) / 2 - 1 ? 'circle' : 'rect';
    }
    if (mode === 'none') return;

    const generator = rough.svg(svg);
    const sketchWidth = Math.max(width - inset * 2, 2);
    const sketchHeight = Math.max(height - inset * 2, 2);

    switch (mode) {
      case 'underline':
        svg.appendChild(generator.line(inset, height - inset, width - inset, height - inset, options));
        break;
      case 'top':
        svg.appendChild(generator.line(inset, inset, width - inset, inset, options));
        break;
      case 'right':
        svg.appendChild(generator.line(width - inset, inset, width - inset, height - inset, options));
        break;
      case 'circle':
        svg.appendChild(generator.ellipse(width / 2, height / 2, sketchWidth, sketchHeight, options));
        break;
      default:
        svg.appendChild(generator.rectangle(inset, inset, sketchWidth, sketchHeight, options));
    }
  }
}
