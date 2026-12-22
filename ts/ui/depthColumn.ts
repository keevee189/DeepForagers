import { computeAtlasPreviewCardPosition, type AtlasNavDirection, type AtlasPreviewObstacle } from '../atlasMap.js';
import {
  computeDepthBands,
  computeDepthLayout,
  depthBandAt,
  anchorDepthM,
  depthToYFraction,
  formatDepthM,
  formatDepthRange,
  formatDiveLabel,
  nextDepthTarget,
  visibleClusterMembers,
  yFractionToDepth,
  type DepthBand,
  type DepthEntry,
  type DepthRow,
  type PlacedDepthCluster,
  type PlacedDepthMarker,
} from '../atlasDepth.js';
import type { DomRefs } from './controllers/domRefs.js';

export interface DepthColumnEntry extends DepthEntry {
  readonly kind: 'diver' | 'episode';
}

export interface DepthColumnHost<E extends DepthColumnEntry> {
  readonly entries: readonly E[];
  /** Matching entry IDs, or `null` when no search is active. */
  searchMatches(): ReadonlySet<string> | null;
  /** Fills and shows the shared `#atlas-preview-card`; `depthText` replaces its map coordinates. */
  fillPreviewCard(entry: E, depthText: string): void;
  renderIcon(el: HTMLElement, entry: E): void;
  launch(entry: E): void;
}

/** Below this column width the ruler, captions and markers use their compact sizes. */
const NARROW_WIDTH_PX = 640;
const PREVIEW_CLOSE_DELAY_MS = 180;
/** Same pause as the map before arrow keys open a preview card, so passing over icons does not flicker. */
const KEYBOARD_PREVIEW_DWELL_MS = 1000;
/** A dive line shorter than this is hidden behind its own icon. */
const MIN_TETHER_PX = 27;
const NEAR_SURFACE_PX = 60;
const SHORT_LINE_PX = 110;
const MINOR_TICKS_PER_BAND = 5;

/**
 * The Atlas `Depth` view: an ocean cross-section in the map's box, with a depth ruler, icon markers placed by depth,
 * cluster badges for crowded depths, and a tether showing how far the selected expedition dives.
 */
export class DepthColumnController<E extends DepthColumnEntry> {
  private readonly entryMap: ReadonlyMap<string, E>;
  private readonly bands: readonly DepthBand[];
  private rows: readonly DepthRow[] = [];
  private width = 0;
  private height = 0;
  private active = false;

  /** Entry whose preview card, tether and ruler depth are showing. */
  private selectedId: string | null = null;
  /** Entry selected by a finger tap: the next tap on it launches. */
  private tappedId: string | null = null;
  private openCluster: PlacedDepthCluster | null = null;
  private lastPointerType = '';
  private closeTimer: number | null = null;
  private keyboardPreviewTimer: number | null = null;
  private quietFocus = false;
  private readonly rangeLabel = document.createElement('div');

  constructor(
    private readonly dom: DomRefs,
    private readonly host: DepthColumnHost<E>
  ) {
    this.entryMap = new Map(host.entries.map((e) => [e.id, e]));
    this.bands = computeDepthBands(host.entries);
    this.rangeLabel.className = 'atlas-depth-range hidden';
    this.rangeLabel.setAttribute('aria-hidden', 'true');
    dom.atlasDepthWrap.appendChild(this.rangeLabel);
    this._renderScale();
    this._bindEvents();
    new ResizeObserver(() => this.syncLayout(false)).observe(this.dom.atlasDepthWrap);
  }

  public setActive(active: boolean): void {
    this.active = active;
    this.clearSelection();
    this.closeCluster(false);
    if (active) this.syncLayout(true);
  }

  /** Recomputes marker positions when the column size changed (or always when `force` is set). */
  public syncLayout(force: boolean): void {
    if (!this.active) return;
    const w = this.dom.atlasDepthWrap.clientWidth;
    const h = this.dom.atlasDepthWrap.clientHeight;
    if (w < 40 || h < 40 || (!force && w === this.width && h === this.height)) return;
    this.width = w;
    this.height = h;
    const narrow = w < NARROW_WIDTH_PX;
    this.dom.atlasDepthWrap.classList.toggle('is-narrow', narrow);
    this.rows = computeDepthLayout(this.host.entries, this.bands, {
      width: w,
      height: h,
      leftInset: narrow ? 58 : 104,
      rightInset: narrow ? 8 : 200,
      pitchX: narrow ? 46 : 54,
      pitchY: 44,
      splitWideRows: !narrow,
    });
    this.clearSelection();
    this.closeCluster(false);
    this._renderMarkers();
  }

  /** Applies the current search: dims misses in place and updates cluster counts. */
  public syncSearch(): void {
    if (!this.active) return;
    const matches = this.host.searchMatches();
    if (this.selectedId && matches && !matches.has(this.selectedId)) this.clearSelection();
    if (this.openCluster) {
      if (visibleClusterMembers(this.openCluster.memberIds, matches).length === 0) this.closeCluster(false);
      else this._renderClusterPanel(this.openCluster);
    }
    this._syncMarkerStates();
  }

  /** Focuses the shallowest marker or cluster that matches the search. */
  public focusFirstMatch(): void {
    this.dom.atlasDepthMarkers.querySelector<HTMLElement>('.is-search-match')?.focus({ preventScroll: true });
  }

  /** Arrow keys: moves focus between icons (inside the open group, if any). The first press lands on the shallowest one. */
  public moveFocus(direction: AtlasNavDirection): boolean {
    const layer = this.openCluster ? this.dom.atlasDepthPanel : this.dom.atlasDepthMarkers;
    const icons = [...layer.querySelectorAll<HTMLElement>('.depth-marker:not(.is-search-dimmed)')];
    if (icons.length === 0) return false;
    const idOf = (el: HTMLElement): string => el.dataset.entryId ?? el.dataset.clusterId!;
    this.dom.atlasDepthWrap.classList.remove('is-mouse-preview');
    // Start from the icon being previewed (by mouse or keys), else from the focused one
    const focused = icons.find((el) => idOf(el) === this.selectedId) ?? icons.find((el) => el === document.activeElement);
    const targets = icons.map((el) => {
      const r = el.getBoundingClientRect();
      return { id: idOf(el), x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
    const nextId = focused ? nextDepthTarget(targets, idOf(focused), direction) : targets[0]!.id;
    const next = icons.find((el) => idOf(el) === nextId)!;
    if (next === document.activeElement && (!this.selectedId || this.selectedId === nextId)) return true;

    this.clearSelection();
    this._focusQuietly(next);
    next.scrollIntoView({ block: 'nearest' });
    const entry = this.entryMap.get(nextId);
    if (entry) {
      this._showDepth(entry);
      this.keyboardPreviewTimer = window.setTimeout(() => {
        if (document.activeElement !== next) {
          this.clearSelection();
          return;
        }
        this._select(entry);
        this.dom.atlasPreviewCard.scrollIntoView({ block: 'nearest' });
      }, KEYBOARD_PREVIEW_DWELL_MS);
    }
    return true;
  }

  public hasOpenLayer(): boolean {
    return this.selectedId !== null || this.openCluster !== null;
  }

  /** `Esc`: closes the preview card first, then the cluster panel. */
  public dismissLayer(): boolean {
    if (this.selectedId) {
      const id = this.selectedId;
      const cardHadFocus = this.dom.atlasPreviewCard.contains(document.activeElement);
      this.clearSelection();
      if (cardHadFocus) this._focusQuietly(this._markerEl(id));
      return true;
    }
    if (this.openCluster) {
      this.closeCluster(true);
      return true;
    }
    return false;
  }

  /** Hides the preview card, tether and ruler depth. */
  public clearSelection(): void {
    this._cancelClose();
    if (this.keyboardPreviewTimer !== null) window.clearTimeout(this.keyboardPreviewTimer);
    this.keyboardPreviewTimer = null;
    this.selectedId = null;
    this.tappedId = null;
    if (!this.active) return;
    this.dom.atlasPreviewCard.classList.add('hidden');
    this.dom.atlasDepthTether.classList.add('hidden');
    this.rangeLabel.classList.add('hidden');
    this.dom.atlasDepthCursor.classList.add('hidden');
    this.dom.atlasDepthWrap.querySelectorAll('.depth-marker.is-selected').forEach((el) => el.classList.remove('is-selected'));
  }

  public closeCluster(restoreFocus: boolean): void {
    const cluster = this.openCluster;
    if (!cluster) return;
    this.openCluster = null;
    this.clearSelection();
    this.dom.atlasDepthPanel.classList.add('hidden');
    const badge = this._clusterEl(cluster.id);
    badge?.setAttribute('aria-expanded', 'false');
    if (restoreFocus) this._focusQuietly(badge);
  }

  private _bindEvents(): void {
    const wrap = this.dom.atlasDepthWrap;
    wrap.addEventListener('pointerdown', (ev) => {
      this.lastPointerType = ev.pointerType;
    }, true);
    wrap.addEventListener('pointermove', (ev) => {
      if (ev.pointerType === 'touch') return;
      const target = ev.target as HTMLElement;
      const marker = target.closest<HTMLElement>('.depth-marker');
      if (marker) {
        // Hover starts from real movement: `mouseenter` also fires when the view opens under a resting pointer
        const entry = this.entryMap.get(marker.dataset.entryId ?? '');
        if (entry && !this.tappedId) {
          wrap.classList.add('is-mouse-preview');
          this._select(entry);
        }
        return;
      }
      if (this.selectedId || this.openCluster) return;
      const y = ev.clientY - wrap.getBoundingClientRect().top;
      const depth = yFractionToDepth(y / this.height, this.bands);
      this._showCursor(y, depth > 3000 ? '3,000 m+' : formatDepthM(Math.round(depth)));
    });
    // The next key brings the focus ring back. If it was hidden, Enter or Space only shows where focus is.
    wrap.addEventListener('keydown', (ev) => {
      if (!wrap.classList.contains('is-mouse-preview')) return;
      wrap.classList.remove('is-mouse-preview');
      const marker = (ev.target as HTMLElement).closest<HTMLElement>('.depth-marker');
      if (marker && !marker.classList.contains('is-selected') && (ev.key === 'Enter' || ev.key === ' ')) ev.preventDefault();
    }, true);
    wrap.addEventListener('pointerleave', () => {
      if (!this.selectedId) this.dom.atlasDepthCursor.classList.add('hidden');
    });
    // A click on open water closes the preview, then the cluster panel
    wrap.addEventListener('click', (ev) => {
      const target = ev.target as HTMLElement;
      if (target.closest('.depth-marker, .atlas-preview-card, .atlas-depth-panel')) return;
      this.clearSelection();
      this.closeCluster(true);
    });
    this.dom.atlasPreviewCard.addEventListener('mouseenter', () => this._cancelClose());
    this.dom.atlasPreviewCard.addEventListener('mouseleave', () => this._scheduleClose());
    this.dom.atlasDepthPanel.addEventListener('focusout', (ev) => {
      const next = ev.relatedTarget as Node | null;
      if (next && !this.dom.atlasDepthPanel.contains(next) && !this.dom.atlasPreviewCard.contains(next)) {
        this.closeCluster(false);
      }
    });
  }

  /** Paints everything that depends only on the zones: water colors, ruler ticks, dividers and captions. */
  private _renderScale(): void {
    const wrap = this.dom.atlasDepthWrap;
    const scale = this.dom.atlasDepthScale;
    scale.textContent = '';
    const add = (cls: string, topFraction: number, text = ''): HTMLElement => {
      const el = document.createElement('span');
      el.className = cls;
      el.style.top = `${(topFraction * 100).toFixed(2)}%`;
      el.textContent = text;
      scale.appendChild(el);
      return el;
    };
    for (const band of this.bands) {
      wrap.style.setProperty(`--depth-${band.id}-top`, `${(band.top * 100).toFixed(2)}%`);
      const isTrench = band.id === 'trench';
      add('depth-tick-label', band.top, band.id === 'sky' ? '+50 m' : `${band.fromM.toLocaleString('en-US')} m${isTrench ? '+' : ''}`)
        .classList.toggle('is-first', band.id === 'sky');
      if (band.id !== 'sky') {
        for (let i = 1; i < MINOR_TICKS_PER_BAND && !isTrench; i++) {
          add('depth-tick-minor', band.top + ((band.bottom - band.top) * i) / MINOR_TICKS_PER_BAND);
        }
        if (band.id !== 'sunlight') add(`depth-divider${isTrench ? ' is-break' : ''}`, band.top, isTrench ? '≈' : '');
      }
      const caption = add(`depth-zone-caption is-${band.id}`, (band.top + band.bottom) / 2);
      const range = document.createElement('span');
      range.className = 'depth-zone-range';
      range.textContent = isTrench ? '3,000 m+' : `${band.fromM.toLocaleString('en-US')}–${band.toM.toLocaleString('en-US')} m`;
      if (band.id === 'sky') caption.textContent = 'Sky';
      else if (isTrench) {
        caption.append(range);
        caption.title = 'Abyssal & Hadal trenches — deeper expeditions coming soon';
      } else caption.append(band.title, range);
    }
  }

  private _createMarker(entry: E): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `depth-marker ${entry.kind === 'episode' ? 'is-episode' : 'is-diver'}`;
    btn.dataset.entryId = entry.id;
    btn.setAttribute('aria-label', `${entry.title} — ${this._depthText(entry)}`);
    const disc = document.createElement('span');
    disc.className = 'depth-marker-disc';
    disc.setAttribute('aria-hidden', 'true');
    this.host.renderIcon(disc, entry);
    btn.appendChild(disc);

    btn.addEventListener('mouseleave', () => this._scheduleClose());
    btn.addEventListener('focus', () => {
      if (!this.quietFocus) this._select(entry);
    });
    btn.addEventListener('click', (ev) => {
      // `detail === 0` is a keyboard or assistive-tech click: launch, like a mouse click
      const isTap = ev.detail !== 0 && this.lastPointerType === 'touch';
      if (isTap && this.tappedId !== entry.id) {
        this._select(entry);
        this.tappedId = entry.id;
        return;
      }
      this.host.launch(entry);
    });
    return btn;
  }

  private _renderMarkers(): void {
    const layer = this.dom.atlasDepthMarkers;
    layer.textContent = '';
    const place = (el: HTMLElement, at: { x: number; y: number }): void => {
      el.style.left = `${at.x.toFixed(1)}px`;
      el.style.top = `${at.y.toFixed(1)}px`;
      layer.appendChild(el);
    };
    for (const row of this.rows) {
      for (const m of row.markers) place(this._createMarker(this.entryMap.get(m.id)!), m);
      if (row.cluster) place(this._createClusterBadge(row.cluster), row.cluster);
    }
    this._syncMarkerStates();
  }

  private _createClusterBadge(cluster: PlacedDepthCluster): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'depth-marker is-cluster';
    btn.dataset.clusterId = cluster.id;
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.setAttribute('aria-expanded', 'false');
    const disc = document.createElement('span');
    disc.className = 'depth-marker-disc';
    disc.setAttribute('aria-hidden', 'true');
    const count = document.createElement('span');
    count.className = 'depth-cluster-count';
    count.setAttribute('aria-hidden', 'true');
    btn.append(disc, count);
    const showRange = (): void => {
      if (!this.selectedId) this._showCursor(cluster.y, formatDepthRange(cluster.range));
    };
    btn.addEventListener('mouseenter', showRange);
    btn.addEventListener('focus', showRange);
    btn.addEventListener('click', () => {
      if (this.openCluster?.id === cluster.id) this.closeCluster(true);
      else this._openClusterPanel(cluster);
    });
    return btn;
  }

  private _syncMarkerStates(): void {
    const matches = this.host.searchMatches();
    const setState = (el: HTMLElement, isMatch: boolean): void => {
      el.classList.toggle('is-search-match', matches !== null && isMatch);
      el.classList.toggle('is-search-dimmed', !isMatch);
      el.tabIndex = isMatch ? 0 : -1;
      if (isMatch) el.removeAttribute('aria-disabled');
      else el.setAttribute('aria-disabled', 'true');
    };
    this.dom.atlasDepthMarkers.querySelectorAll<HTMLElement>('[data-entry-id]').forEach((el) => {
      setState(el, !matches || matches.has(el.dataset.entryId!));
    });
    for (const { cluster } of this.rows) {
      const el = cluster && this._clusterEl(cluster.id);
      if (!cluster || !el) continue;
      const shown = visibleClusterMembers(cluster.memberIds, matches);
      setState(el, shown.length > 0);
      el.querySelector('.depth-cluster-count')!.textContent = String(shown.length);
      const lead = this.entryMap.get(shown[0] ?? cluster.memberIds[0]!)!;
      this.host.renderIcon(el.querySelector<HTMLElement>('.depth-marker-disc')!, lead);
      const count = matches ? `${shown.length} matching of ${cluster.memberIds.length}` : `${shown.length}`;
      el.setAttribute('aria-label', `${count} expeditions at ${formatDepthRange(cluster.range)}. Show them.`);
    }
  }

  private _openClusterPanel(cluster: PlacedDepthCluster): void {
    this.closeCluster(false);
    this.clearSelection();
    this.openCluster = cluster;
    this._renderClusterPanel(cluster);
    this._clusterEl(cluster.id)?.setAttribute('aria-expanded', 'true');
    this._focusQuietly(this.dom.atlasDepthPanel.querySelector<HTMLElement>('.depth-marker'));
  }

  private _renderClusterPanel(cluster: PlacedDepthCluster): void {
    const panel = this.dom.atlasDepthPanel;
    panel.textContent = '';
    const ids = visibleClusterMembers(cluster.memberIds, this.host.searchMatches());
    const head = document.createElement('div');
    head.className = 'atlas-depth-panel-head';
    const title = document.createElement('strong');
    title.textContent = `${ids.length} ${ids.length === 1 ? 'expedition' : 'expeditions'} · ${formatDepthRange(cluster.range)}`;
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'atlas-search-clear';
    close.setAttribute('aria-label', 'Close group');
    close.textContent = '×';
    close.addEventListener('click', () => this.closeCluster(true));
    head.append(title, close);
    const grid = document.createElement('div');
    grid.className = 'atlas-depth-panel-grid';
    for (const id of ids) grid.appendChild(this._createMarker(this.entryMap.get(id)!));
    panel.append(head, grid);
    panel.classList.remove('hidden');
  }

  private _select(entry: E): void {
    if (!this.active) return;
    const el = this._markerEl(entry.id);
    if (!el || el.classList.contains('is-search-dimmed')) return;
    this._cancelClose();
    if (this.selectedId === entry.id) return;
    this.clearSelection();
    this.selectedId = entry.id;
    el.classList.add('is-selected');
    this._showDepth(entry);
    this.host.fillPreviewCard(entry, this._depthText(entry));
    this._positionCard(el);
  }

  /** Shows the entry's depth on the ruler and its dive-range tether. */
  private _showDepth(entry: E): void {
    const range = entry.depthRangeM;
    const spot: PlacedDepthMarker | PlacedDepthCluster | undefined =
      this.openCluster ?? this.rows.flatMap((r) => r.markers).find((m) => m.id === entry.id);
    if (spot) {
      this._showCursor(spot.y, range.cursorLabel ?? formatDepthM(anchorDepthM(range)));
      this._showTether(spot, entry);
    }
  }

  private _depthText(entry: E): string {
    const range = entry.depthRangeM;
    return `${range.cursorLabel ?? formatDepthRange(range)} • ${depthBandAt(anchorDepthM(range), this.bands).title}`;
  }

  private _showCursor(y: number, text: string): void {
    const cursor = this.dom.atlasDepthCursor;
    cursor.textContent = text;
    cursor.style.top = `${Math.max(12, Math.min(this.height - 12, y)).toFixed(1)}px`;
    cursor.classList.remove('hidden');
  }

  /** Dotted line from the marker to the other end of its dive (up to `minDepthM`, or down from the sky), with its range. */
  private _showTether(spot: { x: number; y: number }, entry: E): void {
    const { minDepthM, maxDepthM } = entry.depthRangeM;
    const farDepth = minDepthM < 0 ? maxDepthM : minDepthM;
    const farY = depthToYFraction(farDepth, this.bands) * this.height;
    const fromSky = minDepthM < 0;
    const length = fromSky ? farY - spot.y : spot.y - farY;
    if (this.openCluster || minDepthM === maxDepthM || length < MIN_TETHER_PX) return;
    const tether = this.dom.atlasDepthTether;
    tether.style.left = `${spot.x.toFixed(1)}px`;
    tether.style.top = `${Math.min(farY, spot.y).toFixed(1)}px`;
    tether.style.height = `${length.toFixed(1)}px`;
    tether.classList.remove('hidden');

    const label = this.rangeLabel;
    label.textContent = formatDiveLabel(entry.depthRangeM);
    label.classList.remove('hidden');
    const halfW = label.offsetWidth / 2;
    const halfH = label.offsetHeight / 2;
    let x = spot.x;
    // Lines ending near the surface are labeled in the sky strip, clear of the crowded top row
    const surfaceY = depthToYFraction(0, this.bands) * this.height;
    let y = Math.max(halfH + 2, (farY - surfaceY < NEAR_SURFACE_PX ? surfaceY : farY) - halfH - 3);
    if (fromSky) {
      x = spot.x + MIN_TETHER_PX + halfW;
      y = spot.y;
    } else {
      // Step aside for an icon in the sky strip
      const reach = MIN_TETHER_PX - 3;
      const inWay = this.rows
        .flatMap((r) => r.markers)
        .find((m) => m.id !== entry.id && this.entryMap.get(m.id)!.depthRangeM.minDepthM < 0
          && Math.abs(m.x - x) < reach + halfW && Math.abs(m.y - y) < reach + halfH);
      if (inWay) x = inWay.x + (x < inWay.x ? -1 : 1) * (reach + halfW);
    }
    label.style.left = `${Math.max(halfW + 4, Math.min(this.width - halfW - 4, x)).toFixed(1)}px`;
    label.style.top = `${y.toFixed(1)}px`;
  }

  private _positionCard(anchor: HTMLElement): void {
    const card = this.dom.atlasPreviewCard;
    if (this.openCluster) {
      // Below the group, so its other icons stay reachable
      const panel = this.dom.atlasDepthPanel;
      const below = panel.offsetTop + panel.offsetHeight + 8;
      card.style.left = `${((this.width - card.offsetWidth) / 2).toFixed(1)}px`;
      card.style.top = `${Math.max(12, Math.min(this.height - card.offsetHeight - 12, below)).toFixed(1)}px`;
      return;
    }
    const wrapRect = this.dom.atlasDepthWrap.getBoundingClientRect();
    const centerOf = (el: HTMLElement): { x: number; y: number } => {
      const r = el.getBoundingClientRect();
      return { x: r.left - wrapRect.left + r.width / 2, y: r.top - wrapRect.top + r.height / 2 };
    };
    const obstacles: AtlasPreviewObstacle[] = [...this.dom.atlasDepthMarkers.querySelectorAll<HTMLElement>('.depth-marker')]
      .filter((el) => el !== anchor)
      .map((el) => ({ ...centerOf(el), radius: 22 }));
    if (!this.rangeLabel.classList.contains('hidden')) obstacles.push({ ...centerOf(this.rangeLabel), radius: this.rangeLabel.offsetWidth / 2 });
    const at = centerOf(anchor);
    // A short dive line and its label count as part of the icon, so the card opens beside or beyond them
    const labelReach = this.rangeLabel.classList.contains('hidden') ? 0 : at.y - centerOf(this.rangeLabel).y + this.rangeLabel.offsetHeight / 2;
    const placement = computeAtlasPreviewCardPosition({
      anchorX: at.x,
      anchorY: at.y,
      anchorRadiusX: 24,
      anchorRadiusY: labelReach < SHORT_LINE_PX ? Math.max(24, labelReach) : 24,
      cardWidth: card.offsetWidth,
      cardHeight: card.offsetHeight,
      wrapWidth: this.width,
      wrapHeight: this.height,
      margin: 12,
      gap: 10,
      obstacles,
    });
    card.style.left = `${placement.left.toFixed(1)}px`;
    card.style.top = `${placement.top.toFixed(1)}px`;
    this._keepLabelClearOfCard(at.x);
  }

  /** Moves the range label to the free side of its line when the card covers it, or hides it when neither side is free. */
  private _keepLabelClearOfCard(lineX: number): void {
    const label = this.rangeLabel;
    if (label.classList.contains('hidden')) return;
    const isCovered = (): boolean => {
      const a = label.getBoundingClientRect();
      const b = this.dom.atlasPreviewCard.getBoundingClientRect();
      return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
    };
    if (!isCovered()) return;
    const offset = label.offsetWidth / 2 + 8;
    for (const x of [lineX - offset, lineX + offset]) {
      if (x - offset < 0 || x + offset > this.width) continue;
      label.style.left = `${x.toFixed(1)}px`;
      if (!isCovered()) return;
    }
    label.classList.add('hidden');
  }

  private _markerEl(id: string): HTMLElement | null {
    const layer = this.openCluster ? this.dom.atlasDepthPanel : this.dom.atlasDepthMarkers;
    return layer.querySelector<HTMLElement>(`[data-entry-id="${id}"]`);
  }

  private _clusterEl(id: string): HTMLElement | null {
    return this.dom.atlasDepthMarkers.querySelector<HTMLElement>(`[data-cluster-id="${id}"]`);
  }

  private _focusQuietly(el: HTMLElement | null | undefined): void {
    this.quietFocus = true;
    try {
      el?.focus({ preventScroll: true });
    } finally {
      this.quietFocus = false;
    }
  }

  private _cancelClose(): void {
    if (this.closeTimer !== null) window.clearTimeout(this.closeTimer);
    this.closeTimer = null;
  }

  private _scheduleClose(): void {
    if (!this.active || this.tappedId || !this.selectedId) return;
    this._cancelClose();
    this.closeTimer = window.setTimeout(() => this.clearSelection(), PREVIEW_CLOSE_DELAY_MS);
  }
}
