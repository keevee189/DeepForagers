import {
  ATLAS_CLUSTERS,
  NARROW_ATLAS_WIDTH_PX,
  collectAtlasNavTargets,
  computeAtlasClusterLayout,
  computeAtlasPreviewCardPosition,
  atlasMinClearancePx,
  atlasRegionZoom,
  createAtlasCarouselOrder,
  filterAtlasExpeditions,
  findNextAtlasTarget,
  pickCenterAtlasTarget,
  renderExpeditionAtlas,
  tokenizeAtlasQuery,
  type AtlasClusterId,
  type AtlasLayoutResult,
  type AtlasNavDirection,
  type AtlasNavTarget,
  type AtlasPinInput,
  type AtlasPreviewObstacle,
  type AtlasViewport,
} from '../../atlasMap.js';
import { DIVER_ORDER, DIVER_SPECS } from '../../divers.js';
import { EPISODE_CATALOG } from '../../episodes.js';
import { formatGeoCoordinates } from '../../geoMap.js';
import { diverSilhouetteSvg } from '../../icons.js';
import type { DepthRangeM, DiverSpecies, RareEpisodeId } from '../../types.js';
import { DepthColumnController } from '../depthColumn.js';
import type { DomRefs } from './domRefs.js';

// ==================== IDEA 15: EXPEDITION ATLAS LANDING CONTROLLER ====================

export type AtlasViewMode = 'atlas' | 'depth' | 'list';

interface AtlasCatalogEntry {
  readonly id: string;
  readonly kind: 'diver' | 'episode';
  readonly diverId?: DiverSpecies;
  readonly episodeId?: RareEpisodeId;
  readonly title: string;
  readonly shortLabel: string;
  readonly emoji: string;
  readonly badge: string;
  readonly tag: string;
  readonly description: string;
  readonly placeName: string;
  readonly scientificName?: string;
  readonly lat: number;
  readonly lon: number;
  readonly depthRangeM: DepthRangeM;
}

export interface ExpeditionAtlasCallbacks {
  onLaunchDiver(diver: DiverSpecies): void;
  onLaunchEpisode(episode: RareEpisodeId): void;
  onClusterChange?(clusterId: AtlasClusterId | null): void;
  isReducedMotion(): boolean;
  renderCarouselVisual?(
    canvas: HTMLCanvasElement,
    target: { kind: 'diver'; diverId: DiverSpecies } | { kind: 'episode'; episodeId: RareEpisodeId }
  ): void;
}

/**
 * Manages the Living Ocean Expedition Atlas on the landing overlay:
 * Equal-Earth canvas painting, living animated habitat clusters, smooth regional zoom +
 * deterministic auto-spiderfy, viewport-clamped hover/tap preview cards, and the `All 15` list fallback.
 */
export class ExpeditionAtlasController {
  private static readonly KEYBOARD_PREVIEW_DWELL_MS = 1000;
  private static readonly CAROUSEL_DWELL_SEC = 3.8;
  private static readonly CAROUSEL_TRANSITION_MS = 380;

  private readonly entries: readonly AtlasCatalogEntry[];
  private readonly entryMap = new Map<string, AtlasCatalogEntry>();
  private readonly pinInputs: readonly AtlasPinInput[];
  private readonly ctx: CanvasRenderingContext2D | null;

  private carouselOrder: string[] = [];
  private carouselIndex = 0;
  private carouselElapsedSec = 0;
  private carouselPaused = false;
  private carouselSwapTimer: number | null = null;

  private readonly depth: DepthColumnController<AtlasCatalogEntry>;
  private viewMode: AtlasViewMode = 'atlas';
  private activeClusterId: AtlasClusterId | null = null;
  private focusedTargetId: string | null = null;
  private returnClusterFocusId: AtlasClusterId | null = null;
  private previewTargetId: string | null = null;
  private previewPinnedByTap = false;
  private hoverCloseTimer: number | null = null;
  private keyboardPreviewTimer: number | null = null;
  private suppressNextFocusPreview = false;
  private hoverSuppressedUntilMove = false;
  private lastPointerType = '';
  private lastPointerPos: { x: number; y: number } | null = null;
  private suppressUnlockAnchor: { x: number; y: number } | null = null;

  // Smooth camera state (World View <-> Regional Cluster Zoom)
  private camLat = 0;
  private camLon = 0;
  private camZoom = 1;
  private fromLat = 0;
  private fromLon = 0;
  private fromZoom = 1;
  private toLat = 0;
  private toLon = 0;
  private toZoom = 1;
  private animT = 1;
  private readonly animDurationSec = 0.62;

  private clusterCycleElapsed = 0;
  private clusterCycleStep = 0;
  private lastCssWidth = 0;
  private lastCssHeight = 0;
  private currentLayout: AtlasLayoutResult | null = null;
  private needsRepaint = true;
  private searchQuery = '';
  private matchedIds = new Set<string>();

  constructor(
    private readonly dom: DomRefs,
    private readonly callbacks: ExpeditionAtlasCallbacks
  ) {
    this.ctx = this.dom.atlasCanvas.getContext('2d');
    this.entries = this._buildCatalog();
    for (const entry of this.entries) {
      this.entryMap.set(entry.id, entry);
      this.matchedIds.add(entry.id);
    }
    this.pinInputs = this.entries.map((e) => ({
      id: e.id,
      kind: e.kind,
      lat: e.lat,
      lon: e.lon,
      label: e.shortLabel,
    }));

    this.depth = new DepthColumnController(this.dom, {
      entries: this.entries,
      searchMatches: () => (this.hasActiveSearch() ? this.matchedIds : null),
      fillPreviewCard: (entry, depthText) => this._fillPreviewCard(entry, depthText),
      renderIcon: (el, entry) => this._renderEntryIcon(el, entry),
      launch: (entry) => this._launchEntry(entry),
    });

    this._syncTotalCountLabels();
    this._initCarousel();
    this._renderListFallback();
    this._bindEvents();
  }

  private _syncTotalCountLabels(): void {
    const total = this.entries.length;
    const diverCount = this.entries.filter((e) => e.kind === 'diver').length;
    const epCount = total - diverCount;
    const heroCount = document.getElementById('atlas-total-count');
    if (heroCount) heroCount.textContent = String(total);
    const legendDivers = document.getElementById('atlas-legend-divers');
    if (legendDivers) legendDivers.textContent = `Foraging Heroes (${diverCount})`;
    const legendEps = document.getElementById('atlas-legend-episodes');
    if (legendEps) legendEps.textContent = `Deep-Sea Stories (${epCount})`;
    this.dom.atlasListView.setAttribute('aria-label', `All ${total} Ocean Expeditions`);
  }

  private _buildCatalog(): AtlasCatalogEntry[] {
    const out: AtlasCatalogEntry[] = [];
    for (const diverId of DIVER_ORDER) {
      const spec = DIVER_SPECS[diverId];
      out.push({
        id: `diver:${diverId}`,
        kind: 'diver',
        diverId,
        title: spec.chatLabel,
        shortLabel: spec.shortLabel,
        emoji: spec.bioCard.emoji,
        badge: spec.bioCard.subtitle,
        tag: spec.oxygenStores.pillLabel,
        description: spec.bioCard.description,
        placeName: spec.location.name,
        scientificName: spec.bioCard.name,
        lat: spec.location.lat,
        lon: spec.location.lon,
        depthRangeM: spec.depthRangeM,
      });
    }
    for (const ep of Object.values(EPISODE_CATALOG)) {
      out.push({
        id: `episode:${ep.id}`,
        kind: 'episode',
        episodeId: ep.id,
        title: ep.title,
        shortLabel: ep.shortTitle,
        emoji: ep.emoji,
        badge: `${ep.depthLabel} • ${ep.durationLabel}`,
        tag: `4 Chapters • ${ep.chapters[0]}`,
        description: ep.scienceHook,
        placeName: ep.location.name,
        scientificName: ep.featureFact.name,
        lat: ep.location.lat,
        lon: ep.location.lon,
        depthRangeM: ep.depthRangeM,
      });
    }
    return out;
  }

  private _bindEvents(): void {
    this.dom.btnViewAtlas.addEventListener('click', () => this._switchView('atlas'));
    this.dom.btnViewDepth.addEventListener('click', () => this._switchView('depth'));
    this.dom.btnViewList.addEventListener('click', () => this._switchView('list'));
    this.dom.btnAtlasBack.addEventListener('click', () => this.stepOutCluster());
    this.dom.atlasSearchInput.addEventListener('input', () => {
      this.setSearchQuery(this.dom.atlasSearchInput.value);
    });
    this.dom.btnAtlasSearchClear.addEventListener('click', () => {
      this.clearSearch(false);
      this.focusSearch();
    });
    this.dom.atlasCarousel.addEventListener('mouseenter', () => {
      this.carouselPaused = true;
    });
    this.dom.atlasCarousel.addEventListener('mouseleave', () => {
      this.carouselPaused = false;
    });
    this.dom.atlasCarousel.addEventListener('focusin', () => {
      this.carouselPaused = true;
    });
    this.dom.atlasCarousel.addEventListener('focusout', (e: FocusEvent) => {
      const next = e.relatedTarget as Node | null;
      if (!next || !this.dom.atlasCarousel.contains(next)) {
        this.carouselPaused = false;
      }
    });
    this.dom.btnCarouselPrev.addEventListener('click', () => this._advanceCarousel(-1));
    this.dom.btnCarouselNext.addEventListener('click', () => this._advanceCarousel(1));
    this.dom.atlasCarouselCard.addEventListener('click', () => this._launchActiveCarouselEntry());
    this.dom.atlasCarouselCard.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this._launchActiveCarouselEntry();
      }
    });

    // Clicking open ocean inside the map zooms back out (when zoomed in) or dismisses a tapped preview card
    this.dom.atlasCanvas.addEventListener('click', () => {
      if (this.previewPinnedByTap) {
        this.hidePreview();
        return;
      }
      if (this.activeClusterId !== null) {
        this.stepOutCluster();
      }
    });

    this.dom.atlasPreviewCard.addEventListener('mouseenter', () => {
      if (this.hoverCloseTimer !== null) {
        window.clearTimeout(this.hoverCloseTimer);
        this.hoverCloseTimer = null;
      }
    });

    this.dom.atlasPreviewCard.addEventListener('mouseleave', () => {
      if (this.viewMode === 'atlas' && !this.previewPinnedByTap) {
        this._schedulePreviewClose();
      }
    });

    this.dom.atlasMapWrap.addEventListener('pointerdown', (ev: PointerEvent) => {
      this.lastPointerType = ev.pointerType;
      if (ev.pointerType !== 'touch') {
        this.lastPointerPos = { x: ev.clientX, y: ev.clientY };
      }
    });

    this.dom.atlasMapWrap.addEventListener('pointerover', (ev: PointerEvent) => {
      if (ev.pointerType !== 'touch') {
        this.lastPointerType = ev.pointerType;
      }
    });

    this.dom.atlasMapWrap.addEventListener('keydown', () => {
      this.lastPointerType = '';
    });

    this.dom.atlasMapWrap.addEventListener('pointerleave', () => {
      this.lastPointerPos = null;
    });

    this.dom.atlasMapWrap.addEventListener('pointermove', (ev: PointerEvent) => {
      if (ev.pointerType === 'touch') return;
      this.lastPointerType = ev.pointerType;
      this.lastPointerPos = { x: ev.clientX, y: ev.clientY };
      if (!this.hoverSuppressedUntilMove || this.animT < 1) return;
      if (
        this.suppressUnlockAnchor !== null &&
        Math.hypot(ev.clientX - this.suppressUnlockAnchor.x, ev.clientY - this.suppressUnlockAnchor.y) < 4
      ) {
        return;
      }
      this.hoverSuppressedUntilMove = false;
      this.suppressUnlockAnchor = null;
      if (this.previewPinnedByTap) return;

      const marker = (ev.target as HTMLElement | null)?.closest<HTMLElement>('.atlas-pin, .atlas-cluster');
      if (!marker) return;
      if (marker.classList.contains('atlas-pin')) {
        const entry = this.entryMap.get(marker.dataset.pinId ?? '');
        if (entry) this._showPinPreview(entry);
      } else if (marker.classList.contains('atlas-cluster')) {
        const cid = marker.dataset.clusterId as AtlasClusterId | undefined;
        if (cid) this._showClusterPreview(cid);
      }
    });
  }

  /** Returns the current search query string. */
  public getSearchQuery(): string {
    return this.searchQuery;
  }

  /** Returns true when a non-empty species search filter is active. */
  public hasActiveSearch(): boolean {
    return tokenizeAtlasQuery(this.searchQuery).length > 0;
  }

  /** Returns true when the Atlas search input currently has DOM focus. */
  public isSearchInputFocused(): boolean {
    return document.activeElement === this.dom.atlasSearchInput;
  }

  /** Focuses and selects the Atlas search input. */
  public focusSearch(): void {
    this.dom.atlasSearchInput.focus({ preventScroll: true });
    this.dom.atlasSearchInput.select();
  }

  /** Blurs the Atlas search input if it is currently focused. */
  public blurSearch(): void {
    if (document.activeElement === this.dom.atlasSearchInput) {
      this.dom.atlasSearchInput.blur();
    }
  }

  /** Updates the active species search filter without moving the map camera. */
  public setSearchQuery(query: string): void {
    this.searchQuery = query;
    if (this.dom.atlasSearchInput.value !== query) {
      this.dom.atlasSearchInput.value = query;
    }

    const active = this.hasActiveSearch();
    const matched = active ? filterAtlasExpeditions(this.entries, this.searchQuery) : this.entries;
    this.matchedIds = new Set(matched.map((e) => e.id));

    this.dom.btnAtlasSearchClear.classList.toggle('hidden', query.length === 0);
    if (active) {
      const n = matched.length;
      this.dom.atlasSearchCount.classList.remove('hidden');
      this.dom.atlasSearchCount.classList.toggle('is-empty', n === 0);
      this.dom.atlasSearchCount.textContent =
        n === 0 ? '0 matches' : n === 1 ? '1 match • Enter to launch' : `${n} matches`;
    } else {
      this.dom.atlasSearchCount.classList.add('hidden');
      this.dom.atlasSearchCount.classList.remove('is-empty');
      this.dom.atlasSearchCount.textContent = '';
    }

    if (this.previewTargetId && !this.dom.atlasPreviewCard.classList.contains('hidden')) {
      if (this.previewTargetId.startsWith('cluster:')) {
        const cid = this.previewTargetId.slice('cluster:'.length) as AtlasClusterId;
        const cluster = this.currentLayout?.clusters.find((c) => c.id === cid);
        const hasMatch = cluster?.memberIds.some((id) => this.matchedIds.has(id)) ?? false;
        if (hasMatch) {
          this._showClusterPreview(cid);
        } else {
          this.hidePreview();
        }
      } else if (!this.matchedIds.has(this.previewTargetId)) {
        this.hidePreview();
      }
    }

    this._syncSearchMarkerStates();
    this.depth.syncSearch();
    if (this.currentLayout) {
      this._ensureFocusedTarget(this.currentLayout, this._mapCssWidth(), this._mapCssHeight());
      this._syncFocusedMarkerClass();
    }
    this._renderListFallback();
    this.syncLayout(false);
  }

  /** Clears the active search filter and optionally blurs the search input. */
  public clearSearch(blur = false): void {
    if (this.searchQuery.length > 0 || this.dom.atlasSearchInput.value.length > 0) {
      this.setSearchQuery('');
    }
    if (blur) {
      this.blurSearch();
    }
  }

  /** Resumes Spotlight Expedition Carousel auto-advance (e.g. after returning from a dive). */
  public resumeCarousel(): void {
    this.carouselPaused = false;
  }

  /** Handles `Enter` inside the search input: launches a single match or focuses the first glowing marker. */
  public handleSearchEnter(): boolean {
    if (!this.hasActiveSearch()) return false;
    if (this.matchedIds.size === 1) {
      const onlyId = this.matchedIds.values().next().value as string | undefined;
      const entry = onlyId ? this.entryMap.get(onlyId) : undefined;
      if (!entry) return false;
      this._launchEntry(entry);
      return true;
    }
    if (this.matchedIds.size > 1) {
      this.blurSearch();
      if (this.viewMode === 'atlas' && this.currentLayout) {
        const activeTargets = this._collectActiveNavTargets(this.currentLayout);
        if (activeTargets.length > 0) {
          this._setFocusedTarget(activeTargets[0]!.id, true);
        }
      } else if (this.viewMode === 'depth') {
        this.depth.focusFirstMatch();
      }
      return true;
    }
    return false;
  }

  /** Returns the current Atlas view mode (`atlas` map, `depth` column or `list` index). */
  public getViewMode(): AtlasViewMode {
    return this.viewMode;
  }

  /** Switches between the Equal-Earth map, the ocean depth column and the scrollable index. */
  public setViewMode(mode: AtlasViewMode): void {
    this.hidePreview();
    this.viewMode = mode;
    const views = [
      ['atlas', this.dom.btnViewAtlas, this.dom.atlasMapWrap],
      ['depth', this.dom.btnViewDepth, this.dom.atlasDepthWrap],
      ['list', this.dom.btnViewList, this.dom.atlasListView],
    ] as const;
    for (const [id, btn, panel] of views) {
      btn.classList.toggle('active', id === mode);
      btn.setAttribute('aria-pressed', String(id === mode));
      panel.classList.toggle('hidden', id !== mode);
    }
    // The map and the depth column share one preview card, positioned inside whichever is showing
    (mode === 'depth' ? this.dom.atlasDepthWrap : this.dom.atlasMapWrap).appendChild(this.dom.atlasPreviewCard);
    this._syncToolbarState();
    this.depth.setActive(mode === 'depth');
    if (mode === 'atlas') {
      this.syncLayout(true);
    }
  }

  /** Toggle click: the new view slides in from the side the highlight moves toward. */
  private _switchView(mode: AtlasViewMode): void {
    const order: readonly AtlasViewMode[] = ['atlas', 'depth', 'list'];
    const direction = Math.sign(order.indexOf(mode) - order.indexOf(this.viewMode));
    this.setViewMode(mode);
    if (direction === 0 || this.callbacks.isReducedMotion()) return;

    const panel = { atlas: this.dom.atlasMapWrap, depth: this.dom.atlasDepthWrap, list: this.dom.atlasListView }[mode];
    panel.animate([{ opacity: 0, transform: `translateX(${direction * 20}px)` }, { opacity: 1, transform: 'none' }], {
      duration: 280,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    });
  }

  /** Returns true when the Atlas is currently zoomed into a regional habitat cluster. */
  public isZoomedIn(): boolean {
    return this.activeClusterId !== null;
  }

  /** Returns the currently zoomed Atlas cluster ID, or `null` in World View. */
  public getActiveClusterId(): AtlasClusterId | null {
    return this.activeClusterId;
  }

  /** Steps back one level (to parent macro-region on narrow maps if any, else to World View). */
  public stepOutCluster(): void {
    const leavingClusterId = this.activeClusterId;
    if (leavingClusterId) {
      this.returnClusterFocusId = leavingClusterId;
    }
    if (leavingClusterId && this._mapCssWidth() < NARROW_ATLAS_WIDTH_PX) {
      const parentId = ATLAS_CLUSTERS[leavingClusterId].parentClusterId;
      if (parentId) {
        this.zoomToCluster(parentId);
        return;
      }
    }
    this.zoomToWorld();
  }

  /** Resets the Atlas cleanly back to World View (e.g. when returning from a live dive or pressing Esc). */
  public zoomToWorld(immediate = false, notify = true): void {
    const changed = this.activeClusterId !== null;
    if (changed && !this.returnClusterFocusId && this.activeClusterId) {
      this.returnClusterFocusId = this.activeClusterId;
    }
    this.activeClusterId = null;
    this.focusedTargetId = null;
    this.hidePreview();
    this._startCameraTransition(0, 0, 1, immediate || this.callbacks.isReducedMotion());
    this._syncToolbarState();
    if (notify && changed) {
      this.callbacks.onClusterChange?.(null);
    }
  }

  /** Smoothly zooms into a regional habitat cluster (`peninsula_scotia`, `ross_sea`, `california_current` (Pacific Coast of North America), or `gulf_florida`). */
  public zoomToCluster(clusterId: AtlasClusterId, immediate = false, notify = true): void {
    const def = ATLAS_CLUSTERS[clusterId];
    const changed = this.activeClusterId !== clusterId;
    this.activeClusterId = clusterId;
    if (this.returnClusterFocusId !== clusterId) {
      this.focusedTargetId = null;
    }
    this.hidePreview();
    this._startCameraTransition(def.zoomLat, def.zoomLon, atlasRegionZoom(def, this.pinInputs, this._mapCssWidth(), this._mapCssHeight()), immediate || this.callbacks.isReducedMotion());
    this._syncToolbarState();
    if (notify && changed) {
      this.callbacks.onClusterChange?.(clusterId);
    }
  }

  /** Handles spatial arrow-key navigation (map and Depth view) and Enter activation on the active Atlas map. */
  public handleAtlasKey(key: 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown' | 'Enter'): boolean {
    if (this.viewMode === 'depth' && key !== 'Enter') {
      return this.depth.moveFocus(key.slice('Arrow'.length).toLowerCase() as AtlasNavDirection);
    }
    if (this.viewMode !== 'atlas' || !this.currentLayout) return false;
    const width = this._mapCssWidth();
    const height = this._mapCssHeight();
    this._ensureFocusedTarget(this.currentLayout, width, height);

    if (key === 'Enter') {
      this._clearKeyboardPreviewTimer();
      if (!this.focusedTargetId) return false;
      if (this.focusedTargetId.startsWith('cluster:')) {
        const clusterId = this.focusedTargetId.slice('cluster:'.length) as AtlasClusterId;
        this.zoomToCluster(clusterId);
        return true;
      }
      const entry = this.entryMap.get(this.focusedTargetId);
      if (!entry) return false;
      this._launchEntry(entry);
      return true;
    }

    const dirMap: Record<'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown', AtlasNavDirection> = {
      ArrowLeft: 'left',
      ArrowRight: 'right',
      ArrowUp: 'up',
      ArrowDown: 'down',
    };
    const targets = this._collectActiveNavTargets(this.currentLayout);
    if (targets.length === 0) return false;
    const currentId = this.focusedTargetId ?? pickCenterAtlasTarget(targets, width, height);
    if (!currentId) return false;
    const nextId = findNextAtlasTarget(targets, currentId, dirMap[key], width);
    if (!nextId) return false;
    this.hidePreview();
    this._setFocusedTarget(nextId, true);
    this._scheduleKeyboardPreview(nextId);
    return true;
  }

  /** Current Atlas map width in CSS px (last laid-out width, else measured). */
  private _mapCssWidth(): number {
    return this.lastCssWidth > 0 ? this.lastCssWidth : Math.round(this.dom.atlasMapWrap.getBoundingClientRect().width);
  }

  private _mapCssHeight(): number {
    return this.lastCssHeight > 0 ? this.lastCssHeight : Math.round(this.dom.atlasMapWrap.getBoundingClientRect().height);
  }

  private _startCameraTransition(lat: number, lon: number, zoom: number, immediate: boolean): void {
    this.fromLat = this.camLat;
    this.fromLon = this.camLon;
    this.fromZoom = this.camZoom;
    this.toLat = lat;
    this.toLon = lon;
    this.toZoom = zoom;
    this.hoverSuppressedUntilMove = true;
    if (immediate) {
      this.camLat = lat;
      this.camLon = lon;
      this.camZoom = zoom;
      this.animT = 1;
      this.suppressUnlockAnchor = this.lastPointerPos ? { ...this.lastPointerPos } : null;
    } else {
      this.animT = 0;
      this.suppressUnlockAnchor = null;
    }
    this.needsRepaint = true;
    this.syncLayout(true);
  }

  private _syncToolbarState(): void {
    // Depth always shows the whole ocean, even when the map behind it is zoomed in
    const zoomed = this.activeClusterId !== null && this.viewMode !== 'depth';
    this.dom.btnAtlasBack.classList.toggle('hidden', !zoomed);
    if (this.activeClusterId && zoomed) {
      const def = ATLAS_CLUSTERS[this.activeClusterId];
      this.dom.atlasSectorLabel.textContent = `${def.title} • ${def.subtitle}`;
      const isNarrow = this._mapCssWidth() < NARROW_ATLAS_WIDTH_PX;
      const parentDef = isNarrow && def.parentClusterId ? ATLAS_CLUSTERS[def.parentClusterId] : null;
      this.dom.btnAtlasBack.textContent = parentDef ? `← ${parentDef.narrowLabel ?? parentDef.shortLabel}` : '← World View';
      this.dom.btnAtlasBack.setAttribute(
        'aria-label',
        parentDef ? `Zoom back out to ${parentDef.title}` : 'Zoom back out to World Atlas'
      );
    } else {
      this.dom.atlasSectorLabel.textContent = 'World Ocean View';
    }

    if (this.viewMode === 'depth') {
      this.dom.atlasMapFooter.textContent =
        'Hover or tap any icon to see how deep it goes • Press / to search';
    } else if (this.viewMode === 'list') {
      this.dom.atlasMapFooter.textContent =
        'Click any expedition card to launch • Press / to filter by species, alias, or habitat';
    } else if (zoomed) {
      this.dom.atlasMapFooter.textContent =
        'Hover or tap any marker to preview • Click open ocean or press Esc to zoom back out';
    } else {
      this.dom.atlasMapFooter.textContent =
        'Hover or tap any marker to preview, or select a region cluster to zoom in • Press / to search';
    }
  }

  /** Initializes the randomized Spotlight Expedition Carousel. */
  private _initCarousel(): void {
    const ids = this.entries.map((e) => e.id);
    this.carouselOrder = createAtlasCarouselOrder(ids);
    this.carouselIndex = 0;
    this.carouselElapsedSec = 0;
    this._renderCarouselCard();
  }

  private _renderCarouselCard(): void {
    if (this.carouselOrder.length === 0) return;
    const entryId = this.carouselOrder[this.carouselIndex]!;
    const entry = this.entryMap.get(entryId);
    if (!entry) return;

    const isEpisode = entry.kind === 'episode';
    this.dom.atlasCarouselKind.textContent = isEpisode ? 'Deep-Sea Story' : 'Foraging Hero';
    this.dom.atlasCarouselKind.classList.toggle('is-episode', isEpisode);
    this.dom.atlasCarouselMeta.textContent = `${entry.placeName} • ${entry.badge}`;
    this.dom.atlasCarouselTitle.textContent = `${entry.emoji} ${entry.title}`;
    this.dom.atlasCarouselDesc.textContent = entry.description;
    this.dom.atlasCarouselTag.textContent = entry.tag;
    this.dom.atlasCarouselCta.textContent = isEpisode ? 'Watch Story →' : 'Launch Dive →';
    this.dom.atlasCarouselCounter.textContent = `${this.carouselIndex + 1} / ${this.carouselOrder.length}`;
    this.dom.atlasCarouselCard.setAttribute(
      'aria-label',
      `${entry.title} — ${entry.placeName}. ${isEpisode ? 'Watch story' : 'Launch dive'}`
    );
    this.dom.atlasCarouselProgressFill.style.transform = 'scaleX(0)';
    this.callbacks.renderCarouselVisual?.(
      this.dom.atlasCarouselCanvas,
      isEpisode ? { kind: 'episode', episodeId: entry.episodeId! } : { kind: 'diver', diverId: entry.diverId! }
    );
  }

  private _advanceCarousel(delta: 1 | -1): void {
    if (this.carouselOrder.length === 0) return;
    if (this.carouselSwapTimer !== null) {
      window.clearTimeout(this.carouselSwapTimer);
      this.carouselSwapTimer = null;
    }

    const currentId = this.carouselOrder[this.carouselIndex];
    let nextIdx = this.carouselIndex + delta;
    if (nextIdx >= this.carouselOrder.length) {
      this.carouselOrder = createAtlasCarouselOrder(
        this.entries.map((e) => e.id),
        Math.random,
        currentId
      );
      nextIdx = 0;
    } else if (nextIdx < 0) {
      nextIdx = this.carouselOrder.length - 1;
    }

    this.carouselElapsedSec = 0;
    this.dom.atlasCarouselProgressFill.style.transform = 'scaleX(0)';

    if (this.callbacks.isReducedMotion()) {
      this.carouselIndex = nextIdx;
      this.dom.atlasCarouselCard.classList.remove('is-fading');
      this._renderCarouselCard();
      return;
    }

    const card = this.dom.atlasCarouselCard;
    card.classList.add('is-fading');
    this.carouselSwapTimer = window.setTimeout(() => {
      this.carouselSwapTimer = null;
      this.carouselIndex = nextIdx;
      this._renderCarouselCard();
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          card.classList.remove('is-fading');
        });
      });
    }, ExpeditionAtlasController.CAROUSEL_TRANSITION_MS);
  }

  private _launchActiveCarouselEntry(): void {
    if (this.carouselOrder.length === 0) return;
    const entry = this.entryMap.get(this.carouselOrder[this.carouselIndex]!);
    if (entry) {
      this._launchEntry(entry);
    }
  }

  /** Advances smooth cluster zoom interpolation, cluster glyph cycling, and carousel rotation while landing is visible. */
  public step(rawDt: number): void {
    const dt = Math.max(0, Math.min(0.05, rawDt));
    if (!this.carouselPaused && !this.callbacks.isReducedMotion() && this.carouselSwapTimer === null) {
      this.carouselElapsedSec += dt;
      const pct = Math.min(1, this.carouselElapsedSec / ExpeditionAtlasController.CAROUSEL_DWELL_SEC);
      this.dom.atlasCarouselProgressFill.style.transform = `scaleX(${pct.toFixed(3)})`;
      if (this.carouselElapsedSec >= ExpeditionAtlasController.CAROUSEL_DWELL_SEC) {
        this._advanceCarousel(1);
      }
    }

    if (this.viewMode !== 'atlas') return;
    if (this.animT < 1) {
      this.animT = Math.min(1, this.animT + dt / this.animDurationSec);
      if (this.animT >= 1 && this.hoverSuppressedUntilMove) {
        this.suppressUnlockAnchor = this.lastPointerPos ? { ...this.lastPointerPos } : null;
      }
      const e = this.animT < 0.5 ? 4 * this.animT ** 3 : 1 - Math.pow(-2 * this.animT + 2, 3) / 2;
      this.camLat = this.fromLat + (this.toLat - this.fromLat) * e;
      this.camLon = this.fromLon + (this.toLon - this.fromLon) * e;
      this.camZoom = this.fromZoom + (this.toZoom - this.fromZoom) * e;
      this.needsRepaint = true;
    }

    if (this.needsRepaint) {
      this.syncLayout(false);
    }

    // Gently cycle member emojis inside World-View living habitat clusters (skipped under reduced motion)
    if (this.activeClusterId === null && !this.callbacks.isReducedMotion()) {
      this.clusterCycleElapsed += dt;
      if (this.clusterCycleElapsed >= 2.2) {
        this.clusterCycleElapsed = 0;
        this.clusterCycleStep += 1;
        this._updateClusterGlyphs();
      }
    }
  }

  /** Resizes the HiDPI canvas if needed, recomputes Equal-Earth layout, paints map, and syncs markers. */
  public syncLayout(rebuildMarkers: boolean): void {
    if (this.viewMode === 'depth') this.depth.syncLayout(false);
    if (this.viewMode !== 'atlas') return;
    const rect = this.dom.atlasMapWrap.getBoundingClientRect();
    const cssW = Math.round(rect.width);
    const cssH = Math.round(rect.height);
    if (cssW < 40 || cssH < 40) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const sizeChanged = cssW !== this.lastCssWidth || cssH !== this.lastCssHeight;
    if (sizeChanged) {
      this.lastCssWidth = cssW;
      this.lastCssHeight = cssH;
      this.dom.atlasCanvas.width = Math.round(cssW * dpr);
      this.dom.atlasCanvas.height = Math.round(cssH * dpr);
      this.dom.atlasMapWrap.classList.toggle('is-narrow', cssW < NARROW_ATLAS_WIDTH_PX);
      this._syncToolbarState();
      // Keep a width-dependent regional zoom (compactBelowWidth) right when the map is resized while zoomed in
      if (this.activeClusterId) {
        const zoom = atlasRegionZoom(ATLAS_CLUSTERS[this.activeClusterId], this.pinInputs, cssW, cssH);
        if (zoom !== this.toZoom) {
          if (this.animT >= 1) this.camZoom = zoom;
          this.toZoom = zoom;
        }
      }
    }

    const view: AtlasViewport = {
      width: cssW,
      height: cssH,
      centerLat: this.camLat,
      centerLon: this.camLon,
      zoom: this.camZoom,
    };

    const layout = computeAtlasClusterLayout(this.pinInputs, view, this.activeClusterId, atlasMinClearancePx(cssW));
    this.currentLayout = layout;
    this._ensureFocusedTarget(layout, cssW, cssH);

    if (this.ctx) {
      this.ctx.save();
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderExpeditionAtlas(this.ctx, view, layout, this.hasActiveSearch() ? this.matchedIds : null);
      this.ctx.restore();
    }

    if (rebuildMarkers || sizeChanged || this.dom.atlasMarkerLayer.childElementCount === 0) {
      this._renderMarkers(layout);
    } else {
      this._repositionMarkers(layout);
    }
    this._syncFocusedMarkerClass();

    this._repositionOpenPreview();
    this.needsRepaint = this.animT < 1;
  }

  private _collectActiveNavTargets(layout: AtlasLayoutResult): AtlasNavTarget[] {
    const all = collectAtlasNavTargets(layout);
    if (!this.hasActiveSearch()) return all;
    const clusterMap = new Map(layout.clusters.map((c) => [c.id, c]));
    return all.filter((t) => {
      if (t.id.startsWith('cluster:')) {
        const cid = t.id.slice('cluster:'.length) as AtlasClusterId;
        const cluster = clusterMap.get(cid);
        return cluster ? cluster.memberIds.some((id) => this.matchedIds.has(id)) : false;
      }
      return this.matchedIds.has(t.id);
    });
  }

  private _ensureFocusedTarget(layout: AtlasLayoutResult, width: number, height: number): void {
    const targets = this._collectActiveNavTargets(layout);
    if (targets.length === 0) {
      this.focusedTargetId = null;
      return;
    }
    if (this.returnClusterFocusId) {
      const returnId = `cluster:${this.returnClusterFocusId}`;
      if (targets.some((t) => t.id === returnId)) {
        this.focusedTargetId = returnId;
        this.returnClusterFocusId = null;
        return;
      }
      this.returnClusterFocusId = null;
    }
    if (this.focusedTargetId && targets.some((t) => t.id === this.focusedTargetId)) {
      return;
    }
    // During an animated zoom transition, pick the center target from the destination viewport
    // rather than frame 0 of the previous view.
    let pickTargets = targets;
    if (this.animT < 1) {
      const destView: AtlasViewport = {
        width,
        height,
        centerLat: this.toLat,
        centerLon: this.toLon,
        zoom: this.toZoom,
      };
      const destLayout = computeAtlasClusterLayout(
        this.pinInputs,
        destView,
        this.activeClusterId,
        atlasMinClearancePx(width)
      );
      const destTargets = this._collectActiveNavTargets(destLayout);
      if (destTargets.length > 0) {
        pickTargets = destTargets;
      }
    }
    this.focusedTargetId = pickCenterAtlasTarget(pickTargets, width, height);
  }

  private _syncFocusedMarkerClass(): void {
    this.dom.atlasMarkerLayer.querySelectorAll<HTMLElement>('.atlas-pin').forEach((el) => {
      el.classList.toggle('is-focused', el.dataset.pinId === this.focusedTargetId);
    });
    this.dom.atlasMarkerLayer.querySelectorAll<HTMLElement>('.atlas-cluster').forEach((el) => {
      el.classList.toggle('is-focused', `cluster:${el.dataset.clusterId ?? ''}` === this.focusedTargetId);
    });
  }

  private _setFocusedTarget(targetId: string, focusDomQuietly = false): void {
    this.focusedTargetId = targetId;
    this._syncFocusedMarkerClass();
    if (!focusDomQuietly) return;

    const btn = targetId.startsWith('cluster:')
      ? this.dom.atlasMarkerLayer.querySelector<HTMLElement>(
          `.atlas-cluster[data-cluster-id="${targetId.slice('cluster:'.length)}"]`
        )
      : this.dom.atlasMarkerLayer.querySelector<HTMLElement>(`.atlas-pin[data-pin-id="${targetId}"]`);
    if (btn && document.activeElement !== btn) {
      this.suppressNextFocusPreview = true;
      try {
        btn.focus({ preventScroll: true });
      } finally {
        this.suppressNextFocusPreview = false;
      }
    }
  }

  private _renderMarkers(layout: AtlasLayoutResult): void {
    const activeEl = document.activeElement as HTMLElement | null;
    if (activeEl && this.dom.atlasMarkerLayer.contains(activeEl)) {
      activeEl.blur();
    }
    this.dom.atlasMarkerLayer.textContent = '';
    const isNarrow = this._mapCssWidth() < NARROW_ATLAS_WIDTH_PX;

    for (const pin of layout.pins) {
      const entry = this.entryMap.get(pin.id);
      if (!entry) continue;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `atlas-pin ${entry.kind === 'episode' ? 'is-episode' : 'is-diver'}`;
      btn.dataset.pinId = pin.id;
      btn.style.left = `${pin.x.toFixed(1)}px`;
      btn.style.top = `${pin.y.toFixed(1)}px`;
      btn.setAttribute('aria-label', `${entry.title} — ${entry.placeName}`);

      const disc = document.createElement('span');
      disc.className = 'atlas-pin-disc';
      disc.setAttribute('aria-hidden', 'true');
      this._renderEntryIcon(disc, entry);

      const label = document.createElement('span');
      label.className = 'atlas-pin-label';
      label.textContent = entry.shortLabel;

      btn.appendChild(disc);
      btn.appendChild(label);

      btn.addEventListener('mouseenter', () => {
        if (this.hasActiveSearch() && !this.matchedIds.has(entry.id)) return;
        if (!this.previewPinnedByTap && !this.hoverSuppressedUntilMove && this.animT >= 1) {
          this._setFocusedTarget(entry.id);
          this._showPinPreview(entry);
        }
      });
      btn.addEventListener('focus', () => {
        if (this.hasActiveSearch() && !this.matchedIds.has(entry.id)) return;
        this._setFocusedTarget(entry.id);
        if (!this.suppressNextFocusPreview) {
          this._showPinPreview(entry);
        }
      });
      btn.addEventListener('mouseleave', () => {
        if (!this.previewPinnedByTap) {
          this._schedulePreviewClose();
        }
      });
      btn.addEventListener('pointerdown', (ev: PointerEvent) => {
        if (this.hasActiveSearch() && !this.matchedIds.has(entry.id)) return;
        if (ev.pointerType === 'touch') {
          this._setFocusedTarget(entry.id);
          if (this.previewTargetId === entry.id && this.previewPinnedByTap) {
            this._launchEntry(entry);
          } else {
            ev.preventDefault();
            this.previewPinnedByTap = true;
            this._showPinPreview(entry);
          }
        }
      });
      btn.addEventListener('click', (ev: MouseEvent) => {
        if (this.hasActiveSearch() && !this.matchedIds.has(entry.id)) return;
        // Touch launches via the preview card CTA or second tap; desktop mouse/keyboard launches directly
        if (ev.detail === 0 || !this.previewPinnedByTap) {
          this._launchEntry(entry);
        }
      });

      this.dom.atlasMarkerLayer.appendChild(btn);
    }

    for (const cluster of layout.clusters) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'atlas-cluster';
      btn.dataset.clusterId = cluster.id;
      btn.style.left = `${cluster.x.toFixed(1)}px`;
      btn.style.top = `${cluster.y.toFixed(1)}px`;
      btn.setAttribute(
        'aria-label',
        `${cluster.title}: ${cluster.memberIds.length} expeditions. Click to zoom in.`
      );

      const orb = document.createElement('span');
      orb.className = 'atlas-cluster-orb';
      orb.setAttribute('aria-hidden', 'true');

      const glyph = document.createElement('span');
      glyph.className = 'atlas-cluster-glyph';
      const memberEntries = cluster.memberIds
        .map((id) => this.entryMap.get(id))
        .filter((e): e is AtlasCatalogEntry => Boolean(e));
      glyph.textContent = memberEntries[this.clusterCycleStep % Math.max(1, memberEntries.length)]?.emoji ?? '🌊';

      const count = document.createElement('span');
      count.className = 'atlas-cluster-count';
      count.textContent = String(cluster.memberIds.length);

      orb.appendChild(glyph);
      orb.appendChild(count);

      const label = document.createElement('span');
      label.className = 'atlas-cluster-label';
      label.textContent = isNarrow ? (cluster.def.narrowLabel ?? cluster.def.shortLabel) : cluster.def.shortLabel;

      btn.appendChild(orb);
      btn.appendChild(label);

      btn.addEventListener('mouseenter', () => {
        if (this.lastPointerType === 'touch') return;
        if (this.hasActiveSearch() && !cluster.memberIds.some((id) => this.matchedIds.has(id))) return;
        if (!this.previewPinnedByTap && !this.hoverSuppressedUntilMove && this.animT >= 1) {
          this._setFocusedTarget(`cluster:${cluster.id}`);
          this._showClusterPreview(cluster.id);
        }
      });
      btn.addEventListener('focus', () => {
        if (this.lastPointerType === 'touch' && !btn.matches(':focus-visible')) return;
        if (this.hasActiveSearch() && !cluster.memberIds.some((id) => this.matchedIds.has(id))) return;
        this._setFocusedTarget(`cluster:${cluster.id}`);
        if (!this.suppressNextFocusPreview) {
          this._showClusterPreview(cluster.id);
        }
      });
      btn.addEventListener('mouseleave', () => {
        if (!this.previewPinnedByTap) {
          this._schedulePreviewClose();
        }
      });
      btn.addEventListener('click', () => {
        if (this.hasActiveSearch() && !cluster.memberIds.some((id) => this.matchedIds.has(id))) return;
        this.zoomToCluster(cluster.id);
      });

      this.dom.atlasMarkerLayer.appendChild(btn);
    }

    this._syncSearchMarkerStates();
  }

  private _renderEntryIcon(el: HTMLElement, entry: AtlasCatalogEntry): void {
    if (entry.diverId) {
      el.innerHTML = diverSilhouetteSvg(entry.diverId, 'atlas-pin-svg');
    } else {
      el.textContent = entry.emoji;
    }
  }

  private _syncSearchMarkerStates(): void {
    const active = this.hasActiveSearch();
    const clusterMap = new Map((this.currentLayout?.clusters ?? []).map((c) => [c.id, c]));

    this.dom.atlasMarkerLayer.querySelectorAll<HTMLElement>('.atlas-pin').forEach((el) => {
      const id = el.dataset.pinId ?? '';
      const isMatch = !active || this.matchedIds.has(id);
      el.classList.toggle('is-search-match', active && isMatch);
      el.classList.toggle('is-search-dimmed', active && !isMatch);
      el.tabIndex = active && !isMatch ? -1 : 0;
      if (active && !isMatch) {
        el.setAttribute('aria-disabled', 'true');
      } else {
        el.removeAttribute('aria-disabled');
      }
    });

    this.dom.atlasMarkerLayer.querySelectorAll<HTMLElement>('.atlas-cluster').forEach((el) => {
      const cid = (el.dataset.clusterId ?? '') as AtlasClusterId;
      const cluster = clusterMap.get(cid);
      if (!cluster) return;
      const matchedMembers = active
        ? cluster.memberIds.filter((id) => this.matchedIds.has(id))
        : cluster.memberIds;
      const isMatch = !active || matchedMembers.length > 0;
      el.classList.toggle('is-search-match', active && isMatch);
      el.classList.toggle('is-search-dimmed', active && !isMatch);
      el.tabIndex = active && !isMatch ? -1 : 0;
      if (active && !isMatch) {
        el.setAttribute('aria-disabled', 'true');
      } else {
        el.removeAttribute('aria-disabled');
      }

      const countEl = el.querySelector<HTMLElement>('.atlas-cluster-count');
      if (countEl) {
        countEl.textContent = String(active ? matchedMembers.length : cluster.memberIds.length);
      }
      const glyphEl = el.querySelector<HTMLElement>('.atlas-cluster-glyph');
      if (glyphEl && matchedMembers.length > 0) {
        const memberId = matchedMembers[this.clusterCycleStep % matchedMembers.length]!;
        const entry = this.entryMap.get(memberId);
        if (entry) {
          glyphEl.textContent = entry.emoji;
        }
      }
      el.setAttribute(
        'aria-label',
        active
          ? `${cluster.title}: ${matchedMembers.length} matching of ${cluster.memberIds.length} expeditions. Click to zoom in.`
          : `${cluster.title}: ${cluster.memberIds.length} expeditions. Click to zoom in.`
      );
    });
  }

  private _repositionMarkers(layout: AtlasLayoutResult): void {
    const pinMap = new Map(layout.pins.map((p) => [p.id, p]));
    const clusterMap = new Map(layout.clusters.map((c) => [c.id, c]));

    this.dom.atlasMarkerLayer.querySelectorAll<HTMLElement>('.atlas-pin').forEach((el) => {
      const pin = pinMap.get(el.dataset.pinId ?? '');
      if (pin) {
        el.style.left = `${pin.x.toFixed(1)}px`;
        el.style.top = `${pin.y.toFixed(1)}px`;
      }
    });
    this.dom.atlasMarkerLayer.querySelectorAll<HTMLElement>('.atlas-cluster').forEach((el) => {
      const c = clusterMap.get((el.dataset.clusterId ?? '') as AtlasClusterId);
      if (c) {
        el.style.left = `${c.x.toFixed(1)}px`;
        el.style.top = `${c.y.toFixed(1)}px`;
      }
    });
  }

  private _updateClusterGlyphs(): void {
    if (!this.currentLayout || this.currentLayout.clusters.length === 0) return;
    const active = this.hasActiveSearch();
    for (const cluster of this.currentLayout.clusters) {
      const el = this.dom.atlasMarkerLayer.querySelector<HTMLElement>(
        `.atlas-cluster[data-cluster-id="${cluster.id}"] .atlas-cluster-glyph`
      );
      const pool = active ? cluster.memberIds.filter((id) => this.matchedIds.has(id)) : cluster.memberIds;
      if (!el || pool.length === 0) continue;
      const memberId = pool[this.clusterCycleStep % pool.length]!;
      const entry = this.entryMap.get(memberId);
      if (entry) {
        el.textContent = entry.emoji;
      }
    }
  }

  private _schedulePreviewClose(): void {
    if (this.dom.atlasPreviewCard.classList.contains('hidden')) return;
    if (this.hoverCloseTimer !== null) {
      window.clearTimeout(this.hoverCloseTimer);
    }
    this.hoverCloseTimer = window.setTimeout(() => {
      this.hoverCloseTimer = null;
      if (!this.previewPinnedByTap && !this.dom.atlasPreviewCard.classList.contains('hidden')) {
        this.hidePreview();
      }
    }, 180);
  }

  private _clearKeyboardPreviewTimer(): void {
    if (this.keyboardPreviewTimer !== null) {
      window.clearTimeout(this.keyboardPreviewTimer);
      this.keyboardPreviewTimer = null;
    }
  }

  private _scheduleKeyboardPreview(targetId: string): void {
    this._clearKeyboardPreviewTimer();
    this.keyboardPreviewTimer = window.setTimeout(() => {
      this.keyboardPreviewTimer = null;
      if (this.viewMode !== 'atlas' || this.focusedTargetId !== targetId) return;
      this.previewPinnedByTap = false;
      if (targetId.startsWith('cluster:')) {
        this._showClusterPreview(targetId.slice('cluster:'.length) as AtlasClusterId);
      } else {
        const entry = this.entryMap.get(targetId);
        if (entry) {
          this._showPinPreview(entry);
        }
      }
      if (!this.dom.atlasPreviewCard.classList.contains('hidden')) {
        this.dom.atlasPreviewCard.scrollIntoView({ block: 'nearest' });
      }
    }, ExpeditionAtlasController.KEYBOARD_PREVIEW_DWELL_MS);
  }

  public hidePreview(): void {
    this._clearKeyboardPreviewTimer();
    if (this.hoverCloseTimer !== null) {
      window.clearTimeout(this.hoverCloseTimer);
      this.hoverCloseTimer = null;
    }
    this.previewTargetId = null;
    this.previewPinnedByTap = false;
    this.dom.atlasPreviewCard.classList.add('hidden');
    this.depth.clearSelection();
  }

  /** True while `Esc` has a preview card (or an open depth group) to close. */
  public hasOpenPreview(): boolean {
    if (this.viewMode === 'depth') return this.depth.hasOpenLayer();
    return this.viewMode === 'atlas' && !this.dom.atlasPreviewCard.classList.contains('hidden');
  }

  /** Dismisses an open Atlas preview card in map mode, returning focus to the active marker if needed. */
  public dismissPreview(): boolean {
    if (this.viewMode === 'depth') return this.depth.dismissLayer();
    if (this.viewMode !== 'atlas' || this.dom.atlasPreviewCard.classList.contains('hidden')) {
      return false;
    }
    const activeEl = document.activeElement;
    if (activeEl instanceof HTMLElement && this.dom.atlasPreviewCard.contains(activeEl)) {
      const marker = this.dom.atlasMarkerLayer.querySelector<HTMLElement>('.atlas-pin.is-focused, .atlas-cluster.is-focused');
      marker?.focus({ preventScroll: true });
    }
    this.hidePreview();
    return true;
  }

  private _showPinPreview(entry: AtlasCatalogEntry): void {
    const pin = this.currentLayout?.pins.find((p) => p.id === entry.id);
    if (!pin) return;
    this._clearKeyboardPreviewTimer();
    if (this.hoverCloseTimer !== null) {
      window.clearTimeout(this.hoverCloseTimer);
      this.hoverCloseTimer = null;
    }
    this.previewTargetId = entry.id;
    this._setFocusedTarget(entry.id);
    this._fillPreviewCard(entry, formatGeoCoordinates(entry.lat, entry.lon));
    this._positionPreviewCard(pin.x, pin.y, 'pin', entry.id);
  }

  /** Shows `entry` in the shared preview card; `cornerText` is its coordinates or, in Depth view, its depth. */
  private _fillPreviewCard(entry: AtlasCatalogEntry, cornerText: string): void {
    const card = this.dom.atlasPreviewCard;
    card.classList.remove('hidden', 'is-episode', 'is-diver');
    card.classList.add(entry.kind === 'episode' ? 'is-episode' : 'is-diver');
    card.textContent = '';

    const top = document.createElement('div');
    top.className = 'atlas-preview-top';
    const badge = document.createElement('span');
    badge.className = 'atlas-preview-badge';
    badge.textContent = entry.kind === 'diver' ? 'Foraging Hero' : 'Deep-Sea Story';
    const coords = document.createElement('span');
    coords.className = 'atlas-preview-coords';
    coords.textContent = cornerText;
    top.append(badge, coords);

    const title = document.createElement('div');
    title.className = 'atlas-preview-title';
    title.textContent = `${entry.emoji} ${entry.title}`;

    const place = document.createElement('div');
    place.className = 'atlas-preview-place';
    place.textContent = `${entry.placeName} • ${entry.badge}`;

    const desc = document.createElement('p');
    desc.className = 'atlas-preview-desc';
    desc.textContent = entry.description;

    const footer = document.createElement('div');
    footer.className = 'atlas-preview-footer';
    const tag = document.createElement('span');
    tag.className = 'atlas-preview-tag';
    tag.textContent = entry.tag;
    const cta = document.createElement('button');
    cta.type = 'button';
    cta.className = 'atlas-preview-cta';
    cta.textContent = entry.kind === 'diver' ? 'Launch Dive →' : 'Watch Story →';
    cta.addEventListener('click', (e) => {
      e.stopPropagation();
      this._launchEntry(entry);
    });
    footer.append(tag, cta);

    card.append(top, title, place, desc, footer);
  }

  private _showClusterPreview(clusterId: AtlasClusterId): void {
    const cluster = this.currentLayout?.clusters.find((c) => c.id === clusterId);
    if (!cluster) return;
    this._clearKeyboardPreviewTimer();
    if (this.hoverCloseTimer !== null) {
      window.clearTimeout(this.hoverCloseTimer);
      this.hoverCloseTimer = null;
    }
    this.previewTargetId = `cluster:${cluster.id}`;
    this._setFocusedTarget(`cluster:${cluster.id}`);
    const card = this.dom.atlasPreviewCard;
    card.classList.remove('hidden', 'is-episode');
    card.classList.add('is-diver');
    card.textContent = '';

    const active = this.hasActiveSearch();
    const visibleMemberIds = active
      ? cluster.memberIds.filter((id) => this.matchedIds.has(id))
      : cluster.memberIds;

    const top = document.createElement('div');
    top.className = 'atlas-preview-top';
    const badge = document.createElement('span');
    badge.className = 'atlas-preview-badge';
    badge.textContent = active
      ? `${visibleMemberIds.length} ${visibleMemberIds.length === 1 ? 'match' : 'matches'} of ${cluster.memberIds.length}`
      : `${cluster.memberIds.length} Ocean Expeditions`;
    const coords = document.createElement('span');
    coords.className = 'atlas-preview-coords';
    coords.textContent = formatGeoCoordinates(cluster.def.centerLat, cluster.def.centerLon);
    top.append(badge, coords);

    const title = document.createElement('div');
    title.className = 'atlas-preview-title';
    title.textContent = cluster.title;

    const membersWrap = document.createElement('div');
    membersWrap.className = 'atlas-preview-members';
    for (const id of visibleMemberIds) {
      const entry = this.entryMap.get(id);
      if (!entry) continue;
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `atlas-member-chip ${entry.kind === 'episode' ? 'is-episode' : 'is-diver'}`;
      chip.textContent = `${entry.emoji} ${entry.shortLabel}`;
      const label = entry.kind === 'diver' ? `Launch ${entry.title} dive` : `Watch ${entry.title}`;
      chip.title = label;
      chip.setAttribute('aria-label', label);
      chip.addEventListener('click', (e) => {
        e.stopPropagation();
        this._launchEntry(entry);
      });
      membersWrap.appendChild(chip);
    }

    const footer = document.createElement('div');
    footer.className = 'atlas-preview-footer';
    const tag = document.createElement('span');
    tag.className = 'atlas-preview-tag';
    tag.textContent = cluster.subtitle;
    const cta = document.createElement('button');
    cta.type = 'button';
    cta.className = 'atlas-preview-cta';
    cta.textContent = 'Zoom In →';
    cta.addEventListener('click', (e) => {
      e.stopPropagation();
      this.zoomToCluster(cluster.id);
    });
    footer.append(tag, cta);

    card.append(top, title, membersWrap, footer);
    this._positionPreviewCard(cluster.x, cluster.y, 'cluster', `cluster:${cluster.id}`);
  }

  private _repositionOpenPreview(): void {
    if (!this.previewTargetId || this.dom.atlasPreviewCard.classList.contains('hidden')) return;
    if (!this.currentLayout) return;
    if (this.previewTargetId.startsWith('cluster:')) {
      const clusterId = this.previewTargetId.slice('cluster:'.length) as AtlasClusterId;
      const cluster = this.currentLayout.clusters.find((c) => c.id === clusterId);
      if (cluster) {
        this._positionPreviewCard(cluster.x, cluster.y, 'cluster', this.previewTargetId);
      } else {
        this.hidePreview();
      }
      return;
    }
    const pin = this.currentLayout.pins.find((p) => p.id === this.previewTargetId);
    if (pin) {
      this._positionPreviewCard(pin.x, pin.y, 'pin', this.previewTargetId);
    } else {
      this.hidePreview();
    }
  }

  private _collectPreviewObstacles(excludeTargetId: string): AtlasPreviewObstacle[] {
    if (!this.currentLayout) return [];
    const obstacles: AtlasPreviewObstacle[] = [];
    for (const pin of this.currentLayout.pins) {
      if (pin.id === excludeTargetId) continue;
      obstacles.push({ x: pin.x, y: pin.y, radius: 30 });
    }
    for (const cluster of this.currentLayout.clusters) {
      if (`cluster:${cluster.id}` === excludeTargetId) continue;
      obstacles.push({ x: cluster.x, y: cluster.y, radius: 40 });
    }
    return obstacles;
  }

  private _positionPreviewCard(
    anchorX: number,
    anchorY: number,
    targetKind: 'pin' | 'cluster',
    targetId: string
  ): void {
    const wrapW = this.lastCssWidth || this.dom.atlasMapWrap.clientWidth || 800;
    const wrapH = this.lastCssHeight || this.dom.atlasMapWrap.clientHeight || 400;
    const card = this.dom.atlasPreviewCard;
    const cardW = card.offsetWidth || 300;
    const cardH = card.offsetHeight || 190;

    const placement = computeAtlasPreviewCardPosition({
      anchorX,
      anchorY,
      anchorRadiusX: targetKind === 'cluster' ? 40 : 30,
      anchorRadiusY: targetKind === 'cluster' ? 42 : 34,
      cardWidth: cardW,
      cardHeight: cardH,
      wrapWidth: wrapW,
      wrapHeight: wrapH,
      margin: 12,
      gap: 16,
      obstacles: this._collectPreviewObstacles(targetId),
    });

    card.style.left = `${placement.left.toFixed(1)}px`;
    card.style.top = `${placement.top.toFixed(1)}px`;
  }

  private _launchEntry(entry: AtlasCatalogEntry): void {
    this.hidePreview();
    this.blurSearch();
    if (entry.kind === 'diver' && entry.diverId) {
      this.callbacks.onLaunchDiver(entry.diverId);
    } else if (entry.kind === 'episode' && entry.episodeId) {
      this.callbacks.onLaunchEpisode(entry.episodeId);
    }
  }

  private _renderListFallback(): void {
    const container = this.dom.atlasListView;
    container.textContent = '';

    const active = this.hasActiveSearch();
    const visibleEntries = active
      ? this.entries.filter((e) => this.matchedIds.has(e.id))
      : this.entries;

    if (visibleEntries.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'atlas-list-empty';
      const title = document.createElement('strong');
      title.textContent = 'No matching expeditions';
      const hint = document.createElement('span');
      hint.textContent = 'Try another species, alias, or habitat.';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'atlas-list-clear-btn';
      btn.textContent = 'Clear search';
      btn.addEventListener('click', () => {
        this.clearSearch(false);
        this.focusSearch();
      });
      empty.append(title, hint, btn);
      container.appendChild(empty);
      return;
    }

    const divers = visibleEntries.filter((e) => e.kind === 'diver');
    const episodes = visibleEntries.filter((e) => e.kind === 'episode');

    const renderSection = (heading: string, isEpisode: boolean, list: readonly AtlasCatalogEntry[]): void => {
      const section = document.createElement('div');
      const h = document.createElement('h3');
      h.className = `atlas-list-section-title ${isEpisode ? 'is-episode' : ''}`;
      h.textContent = heading;
      section.appendChild(h);

      const grid = document.createElement('div');
      grid.className = 'atlas-list-grid';

      for (const entry of list) {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = `exp-card ${isEpisode ? 'miracle-card' : 'hero-card'}`;

        const top = document.createElement('div');
        top.className = 'card-top';
        const emblem = document.createElement('span');
        emblem.className = 'card-emblem';
        emblem.setAttribute('aria-hidden', 'true');
        if (entry.kind === 'diver' && entry.diverId) {
          emblem.innerHTML = diverSilhouetteSvg(entry.diverId, 'atlas-list-svg');
        } else {
          emblem.textContent = entry.emoji;
        }
        const pill = document.createElement('span');
        pill.className = 'card-pill';
        pill.textContent = entry.badge;
        top.append(emblem, pill);

        const title = document.createElement('strong');
        title.className = 'card-title';
        title.textContent = entry.title;

        const desc = document.createElement('span');
        desc.className = 'card-desc';
        desc.textContent = entry.description;

        const footer = document.createElement('div');
        footer.className = 'card-footer';
        const tag = document.createElement('span');
        tag.className = 'card-tag';
        tag.textContent = entry.placeName;
        const launch = document.createElement('span');
        launch.className = 'card-launch';
        launch.textContent = isEpisode ? 'Watch →' : 'Launch Dive →';
        footer.append(tag, launch);

        card.append(top, title, desc, footer);
        card.addEventListener('click', () => this._launchEntry(entry));
        grid.appendChild(card);
      }

      section.appendChild(grid);
      container.appendChild(section);
    };

    if (divers.length > 0) {
      renderSection(`Foraging Heroes (${divers.length})`, false, divers);
    }
    if (episodes.length > 0) {
      renderSection(`Miracles from the Deep (${episodes.length})`, true, episodes);
    }
  }
}
