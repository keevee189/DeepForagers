import { DIVER_ORDER, DIVER_SPECS } from '../divers.js';
import { EPISODE_CATALOG } from '../episodes.js';
import type { DepthRangeM, DiverSpecies, RareEpisodeId } from '../types.js';

export interface AtlasCatalogEntry {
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

/** Every dive and story, in the order of the map and the list. */
export function buildAtlasCatalog(): AtlasCatalogEntry[] {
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

/**
 * Puts `parts` and the small `tag` line into a scrolling text area and `cta` on top of its lower right corner, so
 * that no text can ever push the button out of the card. The text fades out behind the button while more follows.
 */
export function layoutAtlasPreviewCard(
  card: HTMLElement,
  parts: readonly HTMLElement[],
  tag: HTMLElement,
  cta: HTMLButtonElement
): void {
  const body = document.createElement('div');
  body.className = 'atlas-preview-body';
  const footer = document.createElement('div');
  footer.className = 'atlas-preview-footer';
  footer.append(tag);
  body.append(...parts, footer);
  card.append(body, cta);

  const sync = (): void => {
    // On larger screens the last line sits beside the button and leaves room for it
    body.style.setProperty('--cta-w', `${cta.offsetWidth}px`);
    body.style.setProperty('--cta-h', `${cta.offsetHeight}px`);
    body.classList.toggle('has-more', body.scrollHeight - body.clientHeight - body.scrollTop > 2);
  };
  sync();
  body.addEventListener('scroll', sync, { passive: true });
  new ResizeObserver(sync).observe(body);
  // While the text has the focus, the arrows scroll it instead of moving between markers
  body.addEventListener('keydown', (e) => {
    if (e.target === body && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) e.stopPropagation();
  });
}

/**
 * Fills `card` with the texts of `entry` and shows it: the map pin's card, and the card behind the top bar's story icon.
 * `cornerText` is its coordinates or, in Depth view, its depth. Without `onLaunch` it has no start button.
 */
export function fillAtlasPreviewCard(
  card: HTMLElement,
  entry: AtlasCatalogEntry,
  cornerText: string,
  onLaunch?: () => void
): void {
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

  const tag = document.createElement('span');
  tag.className = 'atlas-preview-tag';
  tag.textContent = entry.tag;
  if (onLaunch) {
    const cta = document.createElement('button');
    cta.type = 'button';
    cta.className = 'atlas-preview-cta';
    cta.textContent = entry.kind === 'diver' ? 'Launch Dive →' : 'Watch Story →';
    cta.addEventListener('click', (e) => {
      e.stopPropagation();
      onLaunch();
    });
    layoutAtlasPreviewCard(card, [top, title, place, desc], tag, cta);
    return;
  }

  const footer = document.createElement('div');
  footer.className = 'atlas-preview-footer';
  footer.append(tag);
  card.append(top, title, place, desc, footer);
}
