import { computeAtlasPreviewCardPosition, type AtlasNavDirection, type AtlasPreviewObstacle } from '../atlasMap.js';
import {
  DEPTH_CARD_COLUMN_PX,
  DEPTH_CARD_MARGIN_PX,
  DEPTH_ICON_RADIUS_PX,
  DEPTH_SLIM_RULER_PX,
  DEPTH_START_IDS,
  DEPTH_TABLET_WIDTH_PX,
  computeDepthBands,
  computeDepthLayout,
  depthBandAt,
  depthCardLeft,
  depthSpreadOptions,
  anchorDepthM,
  formatDepthM,
  formatDepthRange,
  isHeadingToRect,
  loadDepthStart,
  nextDepthTarget,
  pickDepthStart,
  saveDepthStart,
  spreadDepthRows,
  visibleClusterMembers,
  yFractionToDepth,
  type DepthBand,
  type DepthEntry,
  type DepthRow,
  type PlacedDepthCluster,
  type PlacedDepthMarker,
} from '../atlasDepth.js';
import { isCompactCanvas } from '../render/hudLayout.js';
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

/** Below this column width a phone uses its compact sizes, and any column is tall enough to give each icon a place. */
const NARROW_WIDTH_PX = 700;
const PREVIEW_CLOSE_DELAY_MS = 180;
/** With the fixed card, both count from the mouse's last movement. */
const FIXED_CARD_CLOSE_DELAY_MS = 320;
const PASSING_ICON_DELAY_MS = 110;
/** The mouse's direction is measured over about this long. */
const TRAIL_MS = 60;
const HEADING_PAD_PX = 24;
/** Gap between a dotted line and the zone name under it. */
const ZONE_NAME_DROP_PX = 3;
/** Same pause as the map before arrow keys open a preview card, so passing over icons does not flicker. */
const KEYBOARD_PREVIEW_DWELL_MS = 1000;
const POST_SCROLL_TAP_GUARD_MS = 1200;
const POST_SCROLL_TAP_RADIUS_PX = 28;
const MINOR_TICKS_PER_BAND = 5;

/**
 * The Atlas `Depth` view: an ocean cross-section in the map's box, with a depth ruler, icon markers placed by depth,
 * and cluster badges for crowded depths.
 */
export class DepthColumnController<E extends DepthColumnEntry> {
  private readonly entryMap: ReadonlyMap<string, E>;
  private readonly bands: readonly DepthBand[];
  private readonly zoneNames: { el: HTMLElement; band: DepthBand }[] = [];
  private rows: readonly DepthRow[] = [];
  private width = 0;
  private height = 0;
  private active = false;
  /** Tablets and desktop: the card has its own place at the top right. Phones open it beside the icon. */
  private fixedCard = false;

  /** Entry whose preview card and ruler depth are showing. */
  private selectedId: string | null = null;
  /** Entry selected by a finger tap: the next tap on it launches. */
  private tappedId: string | null = null;
  private lastTapScroll: { x: number; y: number; t: number; marker: HTMLElement; top: number } | null = null;
  private openCluster: PlacedDepthCluster | null = null;
  private lastPointerType = '';
  /** Touch pointer currently sliding along the left depth scale. */
  private scaleScrubPointerId: number | null = null;
  private closeTimer: number | null = null;
  private keyboardPreviewTimer: number | null = null;
  private quietFocus = false;
  /** Phones: the starting animal, highlighted without a card. */
  private highlightedId: string | null = null;
  /** The icon the mouse is crossing on its way to the card. */
  private passingTimer: number | null = null;
  private trail: { x: number; y: number; t: number }[] = [];

  constructor(
    private readonly dom: DomRefs,
    private readonly host: DepthColumnHost<E>
  ) {
    this.entryMap = new Map(host.entries.map((e) => [e.id, e]));
    this.bands = computeDepthBands(host.entries);
    this._renderScale();
    this._bindEvents();
    new ResizeObserver(() => this.syncLayout(false)).observe(this.dom.atlasDepthWrap);
    // A window can become a phone's by height alone, which leaves the column's own size as it was
    window.addEventListener('resize', () => this.syncLayout(false));
  }

  public setActive(active: boolean): void {
    this.clearSelection();
    this.closeCluster(false);
    this.active = active;
    if (!active) return;
    this.syncLayout(true);
    this._openStartingAnimal();
  }

  /** Back from a dive or story: opens the animal just left. */
  public showReturn(entryId: string): void {
    if (!this.active) return;
    this.syncLayout(true);
    this._openInitial(entryId);
  }

  /** Recomputes marker positions when the column size changed (or always when `force` is set). */
  public syncLayout(force: boolean): void {
    if (!this.active) return;
    const wrap = this.dom.atlasDepthWrap;
    const fixedCard = !isCompactCanvas(window.innerWidth, window.innerHeight);
    const w = wrap.clientWidth;
    if (w < 40) return;
    // Decides the height, so it comes before measuring it
    const narrow = w < NARROW_WIDTH_PX;
    wrap.classList.toggle('is-tall', narrow);
    const h = wrap.clientHeight;
    if (h < 40) return;
    if (!force && w === this.width && h === this.height && fixedCard === this.fixedCard) return;
    const openId = this.openCluster ? null : this.selectedId;
    const wasTapped = this.tappedId !== null;
    const highlightedId = this.highlightedId;
    this.width = w;
    this.height = h;
    this.fixedCard = fixedCard;
    wrap.classList.toggle('is-narrow', narrow && !fixedCard);
    wrap.classList.toggle('has-fixed-card', fixedCard);
    wrap.classList.toggle('is-tablet', fixedCard && w < DEPTH_TABLET_WIDTH_PX);
    const rows = computeDepthLayout(this.host.entries, this.bands, {
      width: w,
      height: h,
      leftInset: narrow ? 58 : 104,
      rightInset: narrow ? 8 : 200,
      pitchX: narrow ? 46 : 54,
      pitchY: 44,
      splitWideRows: !narrow,
    });
    this.rows = fixedCard
      ? spreadDepthRows(rows, depthSpreadOptions(w, narrow ? 46 : 54))
      : rows;
    this.clearSelection();
    this.closeCluster(false);
    this._renderMarkers();
    this._placeZoneNames();
    const openEntry = this.entryMap.get(openId ?? '');
    if (openEntry) {
      this._select(openEntry);
      if (wasTapped) {
        this.tappedId = this.selectedId;
        if (this.selectedId) this._scrollCardIntoView();
      }
      // The new size put it into a group
      if (!this.selectedId) this._highlight(openEntry.id);
    } else if (highlightedId) this._highlight(highlightedId);
  }

  /** Applies the current search: dims misses in place and updates cluster counts. */
  public syncSearch(): void {
    if (!this.active) return;
    const matches = this.host.searchMatches();
    const shownId = this.selectedId ?? this.highlightedId;
    if (shownId && matches && !matches.has(shownId)) this.clearSelection();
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

  /** Hides the preview card and ruler depth. */
  public clearSelection(): void {
    this._cancelClose();
    if (this.keyboardPreviewTimer !== null) window.clearTimeout(this.keyboardPreviewTimer);
    this.keyboardPreviewTimer = null;
    this.selectedId = null;
    this.tappedId = null;
    this.lastTapScroll = null;
    this.highlightedId = null;
    if (!this.active) return;
    this.dom.atlasPreviewCard.classList.add('hidden');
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

  private _showCursorAtClientY(clientY: number): void {
    const y = Math.max(0, Math.min(this.height, clientY - this.dom.atlasDepthWrap.getBoundingClientRect().top));
    const depth = yFractionToDepth(y / this.height, this.bands);
    this._showCursor(y, depth > 3000 ? '3,000 m+' : formatDepthM(Math.round(depth)));
  }

  private _bindEvents(): void {
    const wrap = this.dom.atlasDepthWrap;
    wrap.addEventListener('pointerdown', (ev) => {
      this.lastPointerType = ev.pointerType;
      const target = ev.target as HTMLElement | null;
      if (ev.pointerType === 'touch' && target?.classList.contains('atlas-depth-rail')) {
        this.scaleScrubPointerId = ev.pointerId;
        target.setPointerCapture?.(ev.pointerId);
        this.clearSelection();
        this.closeCluster(false);
        this._showCursorAtClientY(ev.clientY);
      }
    }, true);
    wrap.addEventListener('pointermove', (ev) => {
      if (ev.pointerType === 'touch') {
        if (this.scaleScrubPointerId === ev.pointerId) {
          this._showCursorAtClientY(ev.clientY);
        }
        return;
      }
      const target = ev.target as HTMLElement;
      const marker = target.closest<HTMLElement>('.depth-marker');
      const heading = this._isHeadingToCard(ev);
      this._cancelPassing();
      if (marker) {
        // Hover starts from real movement: `mouseenter` also fires when the view opens under a resting pointer
        const entry = this.entryMap.get(marker.dataset.entryId ?? '');
        if (entry) {
          const preview = (): void => {
            this.tappedId = null;
            wrap.classList.add('is-mouse-preview');
            // The way to a new icon says nothing about the way to its card
            if (entry.id !== this.selectedId) this.trail = this.trail.slice(-1);
            this._select(entry);
          };
          if (heading && entry.id !== this.selectedId) {
            this._cancelClose();
            this.passingTimer = window.setTimeout(preview, PASSING_ICON_DELAY_MS);
          } else preview();
        }
        return;
      }
      // A pending close waits until the mouse stops
      if (this.closeTimer !== null && this._usesFixedPlace()) this._scheduleClose();
      if (this.selectedId || this.openCluster) return;
      this._showCursorAtClientY(ev.clientY);
    });
    const endScaleScrub = (ev: PointerEvent): void => {
      if (this.scaleScrubPointerId === ev.pointerId) {
        this.scaleScrubPointerId = null;
      }
    };
    wrap.addEventListener('pointerup', endScaleScrub, true);
    wrap.addEventListener('pointercancel', endScaleScrub, true);
    // Focus arriving (for example by Tab from outside) always shows its ring
    wrap.addEventListener('focusin', () => wrap.classList.remove('is-mouse-preview'));
    // The next key brings the focus ring back. If it was hidden, Enter or Space only shows where focus is.
    wrap.addEventListener('keydown', (ev) => {
      if (!wrap.classList.contains('is-mouse-preview')) return;
      wrap.classList.remove('is-mouse-preview');
      const marker = (ev.target as HTMLElement).closest<HTMLElement>('.depth-marker');
      if (marker && !marker.classList.contains('is-selected') && (ev.key === 'Enter' || ev.key === ' ')) ev.preventDefault();
    }, true);
    wrap.addEventListener('pointerleave', (ev) => {
      if (ev.pointerType === 'touch') return;
      this.trail = [];
      this._cancelPassing();
      if (!this.selectedId) this.dom.atlasDepthCursor.classList.add('hidden');
    });
    // A click on open water closes the preview, then the cluster panel; on touch, it also shows the depth there
    wrap.addEventListener('click', (ev) => {
      const target = ev.target as HTMLElement;
      if (target.closest('.depth-marker, .atlas-preview-card, .atlas-depth-panel')) return;
      if (this.tappedId !== null && this._isStaleTapAfterScroll(ev)) return;
      this.clearSelection();
      this.closeCluster(true);
      if (this.lastPointerType === 'touch') {
        this._showCursorAtClientY(ev.clientY);
      }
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
    const rail = document.createElement('div');
    rail.className = 'atlas-depth-rail';
    rail.setAttribute('aria-hidden', 'true');
    scale.appendChild(rail);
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
      const tick = add('depth-tick-label', band.top, band.id === 'sky' ? '+50' : band.fromM.toLocaleString('en-US'));
      tick.classList.toggle('is-first', band.id === 'sky');
      const unit = document.createElement('span');
      unit.className = 'depth-tick-unit';
      unit.textContent = ' m';
      tick.append(unit, isTrench ? '+' : '');
      if (band.id !== 'sky') {
        for (let i = 1; i < MINOR_TICKS_PER_BAND && !isTrench; i++) {
          add('depth-tick-minor', band.top + ((band.bottom - band.top) * i) / MINOR_TICKS_PER_BAND);
        }
        if (band.id !== 'sunlight') add('depth-divider', band.top);
        if (isTrench) add('depth-scale-break', band.top, '≈');
      }
      const caption = add(`depth-zone-caption is-${band.id}`, (band.top + band.bottom) / 2);
      const range = document.createElement('span');
      range.className = 'depth-zone-range';
      range.textContent = isTrench ? '3,000 m+' : `${band.fromM.toLocaleString('en-US')}–${band.toM.toLocaleString('en-US')} m`;
      if (band.id === 'sky') caption.textContent = 'Sky';
      else if (isTrench) {
        caption.append(range);
      } else caption.append(band.title, range);

      const name = add(`depth-zone-name is-${band.id}`, band.top, band.title);
      this.zoneNames.push({ el: name, band });
      if (isTrench) caption.title = name.title = 'Abyssal & Hadal trenches — deeper expeditions coming soon';
    }
  }

  /**
   * Puts each zone name just under the zone's upper line, or just above its lower one, as far right as neither the
   * card nor an icon covers it.
   */
  private _placeZoneNames(): void {
    if (!this.fixedCard) return;
    const icons = this.rows.flatMap((r) => (r.cluster ? [r.cluster] : r.markers));
    const reach = DEPTH_ICON_RADIUS_PX + 4;
    const edge = DEPTH_CARD_MARGIN_PX + 4;
    for (const { el, band } of this.zoneNames) {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const drop = h / 2 + ZONE_NAME_DROP_PX;
      const freeLeft = (y: number): number => {
        let right = y - h / 2 < DEPTH_CARD_COLUMN_PX ? depthCardLeft(this.width) - edge : this.width - edge;
        const near = icons.filter((m) => Math.abs(m.y - y) < reach + h / 2).sort((a, b) => b.x - a.x);
        for (const m of near) if (m.x + reach > right - w) right = Math.min(right, m.x - reach);
        return right - w;
      };
      const spots = [band.top * this.height + drop, band.bottom * this.height - drop].map((y) => ({ y, x: freeLeft(y) }));
      const spot = spots.find(({ x }) => x >= DEPTH_SLIM_RULER_PX + 24);
      el.style.visibility = spot ? '' : 'hidden';
      if (!spot) continue;
      el.style.left = `${spot.x.toFixed(1)}px`;
      el.style.top = `${spot.y.toFixed(1)}px`;
    }
  }

  /** An open group keeps its card below it, on every screen. */
  private _usesFixedPlace(): boolean {
    return this.fixedCard && !this.openCluster;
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
        if (this.tappedId !== null && this._isStaleTapAfterScroll(ev)) return;
        this.lastTapScroll = { x: ev.clientX, y: ev.clientY, t: performance.now(), marker: btn, top: btn.getBoundingClientRect().top };
        this._select(entry);
        this.tappedId = entry.id;
        this._scrollCardIntoView();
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

  /** Opens one animal when the view appears. Test mode always shows the same one and saves nothing. */
  private _openStartingAnimal(): void {
    if (new URLSearchParams(window.location.search).get('test') === 'true') {
      this._openInitial(DEPTH_START_IDS[0]);
      return;
    }
    const storage = (): Storage => window.localStorage;
    const id = pickDepthStart(loadDepthStart(storage), Math.random);
    if (this._openInitial(id)) saveDepthStart(id, storage);
  }

  /** Opens an animal without a click: with its card, or only highlighted on phones and inside a group. */
  private _openInitial(entryId: string): boolean {
    const entry = this.entryMap.get(entryId);
    if (!entry) return false;
    if (this.fixedCard && this._markerEl(entryId)) {
      this._select(entry);
      return this.selectedId === entryId;
    }
    return this._highlight(entryId);
  }

  private _highlight(entryId: string): boolean {
    const cluster = this.rows.find((r) => r.cluster?.memberIds.includes(entryId))?.cluster;
    const el = cluster ? this._clusterEl(cluster.id) : this._markerEl(entryId);
    const matches = this.host.searchMatches();
    if (!el || (matches && !matches.has(entryId))) return false;
    el.classList.add('is-selected');
    this.highlightedId = entryId;
    return true;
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
    this.host.fillPreviewCard(entry, this._cardDepthText(entry));
    this._positionCard(el);
  }

  /** Shows the entry's depth on the ruler. */
  private _showDepth(entry: E): void {
    const range = entry.depthRangeM;
    const spot: PlacedDepthMarker | PlacedDepthCluster | undefined =
      this.openCluster ?? this.rows.flatMap((r) => r.markers).find((m) => m.id === entry.id);
    if (spot) {
      this._showCursor(spot.y, range.cursorLabel ?? formatDepthM(anchorDepthM(range)));
    }
  }

  /** The narrower cards leave out the zone, which would wrap; its name is on the column. */
  private _cardDepthText(entry: E): string {
    if (this.fixedCard && this.width >= DEPTH_TABLET_WIDTH_PX) return this._depthText(entry);
    return entry.depthRangeM.cursorLabel ?? formatDepthRange(entry.depthRangeM);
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

  /** A tapped icon near the edge of the screen: the page moves just far enough to show the whole card. */
  private _scrollCardIntoView(): void {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.dom.atlasPreviewCard.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
  }

  /** True when a second touch tap lands on the same spot right after scrolling moved the tapped icon away. */
  private _isStaleTapAfterScroll(ev: MouseEvent): boolean {
    const tap = this.lastTapScroll;
    if (!tap || this.lastPointerType !== 'touch') return false;
    const stale =
      performance.now() - tap.t <= POST_SCROLL_TAP_GUARD_MS &&
      Math.hypot(ev.clientX - tap.x, ev.clientY - tap.y) <= POST_SCROLL_TAP_RADIUS_PX &&
      tap.marker.isConnected &&
      Math.abs(tap.marker.getBoundingClientRect().top - tap.top) > 2;
    this.lastTapScroll = null;
    return stale;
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
    if (this.fixedCard) {
      card.style.left = `${depthCardLeft(this.width)}px`;
      card.style.top = `${DEPTH_CARD_MARGIN_PX}px`;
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
    const at = centerOf(anchor);
    const placement = computeAtlasPreviewCardPosition({
      anchorX: at.x,
      anchorY: at.y,
      anchorRadiusX: 24,
      anchorRadiusY: 24,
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
    this._cancelPassing();
  }

  private _cancelPassing(): void {
    if (this.passingTimer !== null) window.clearTimeout(this.passingTimer);
    this.passingTimer = null;
  }

  /** Records the mouse's way and tells whether it leads to the open card. */
  private _isHeadingToCard(ev: PointerEvent): boolean {
    const now = performance.now();
    const point = { x: ev.clientX, y: ev.clientY, t: now };
    // Keep one point from before the window: the place where the mouse last rested
    while (this.trail.length > 1 && this.trail[1]!.t <= now - TRAIL_MS) this.trail.shift();
    const from = this.trail[0];
    this.trail.push(point);
    if (!from || !this.selectedId || !this._usesFixedPlace()) return false;
    return isHeadingToRect(from, point, this.dom.atlasPreviewCard.getBoundingClientRect(), HEADING_PAD_PX);
  }

  private _scheduleClose(): void {
    if (!this.active || this.tappedId || !this.selectedId) return;
    this._cancelClose();
    this.closeTimer = window.setTimeout(
      () => this.clearSelection(),
      this._usesFixedPlace() ? FIXED_CARD_CLOSE_DELAY_MS : PREVIEW_CLOSE_DELAY_MS
    );
  }
}
