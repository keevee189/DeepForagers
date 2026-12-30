import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { preyHunterTag } from '../../ts/data.js';
import { PREY_CATALOG } from '../../ts/content.js';
import { DIVER_SPECS, DIVER_ORDER } from '../../ts/divers.js';
import { getPreyCatalogForDiver } from '../../ts/data.js';

describe('preyHunterTag', () => {
  it("narwhal can catch arctic_cod → returns ''", () => {
    assert.equal(preyHunterTag('arctic_cod', 'narwhal'), '');
  });

  it("whale cannot catch arctic_cod → returns 'Narwhal Only'", () => {
    assert.equal(preyHunterTag('arctic_cod', 'whale'), 'Narwhal Only');
  });

  it("narwhal cannot catch japanese_anchovy → returns 'Bluefin Tuna Only'", () => {
    assert.equal(preyHunterTag('japanese_anchovy', 'narwhal'), 'Bluefin Tuna Only');
  });

  it("never returns the active diver's own shortLabel + 'Only'", () => {
    for (const diver of DIVER_ORDER) {
      for (const prey of PREY_CATALOG) {
        const tag = preyHunterTag(prey.id, diver);
        const ownLabel = `${DIVER_SPECS[diver].shortLabel} Only`;
        assert.notEqual(
          tag,
          ownLabel,
          `preyHunterTag('${prey.id}', '${diver}') returned '${ownLabel}' — the active diver (${DIVER_SPECS[diver].shortLabel}) cannot hunt '${prey.name}' but the tag says it can`,
        );
      }
    }
  });

  it("returns '' whenever the active diver's catalog contains the prey", () => {
    for (const diver of DIVER_ORDER) {
      const activeCatalog = getPreyCatalogForDiver(diver);
      const activeIds = new Set(activeCatalog.map((p) => p.id));
      for (const prey of PREY_CATALOG) {
        if (activeIds.has(prey.id)) {
          assert.equal(
            preyHunterTag(prey.id, diver),
            '',
            `preyHunterTag('${prey.id}', '${diver}') returned '${preyHunterTag(prey.id, diver)}' but the active diver can hunt it`,
          );
        }
      }
    }
  });

  it("reports any prey with 0 hunters", () => {
    // Verify none: each prey should be hunted by at least one diver
    for (const prey of PREY_CATALOG) {
      let hunterCount = 0;
      for (const diver of DIVER_ORDER) {
        const catalog = getPreyCatalogForDiver(diver);
        if (catalog.some((p) => p.id === prey.id)) hunterCount++;
      }
      assert.ok(
        hunterCount > 0,
        `prey '${prey.id}' (${prey.name}) has 0 hunters — data gap`,
      );
    }
  });
});
