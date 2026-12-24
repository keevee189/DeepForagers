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

  const footer = document.createElement('div');
  footer.className = 'atlas-preview-footer';
  const tag = document.createElement('span');
  tag.className = 'atlas-preview-tag';
  tag.textContent = entry.tag;
  footer.append(tag);
  if (onLaunch) {
    const cta = document.createElement('button');
    cta.type = 'button';
    cta.className = 'atlas-preview-cta';
    cta.textContent = entry.kind === 'diver' ? 'Launch Dive →' : 'Watch Story →';
    cta.addEventListener('click', (e) => {
      e.stopPropagation();
      onLaunch();
    });
    footer.append(cta);
  }

  card.append(top, title, place, desc, footer);
}
