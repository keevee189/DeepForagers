import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { computeStoryGhostKeyframes, type StoryGhostRect } from '../../ts/ui/controllers.js';

function rectsOverlap(a: StoryGhostRect, b: StoryGhostRect): boolean {
  return (
    a.left < b.left + b.width &&
    a.left + a.width > b.left &&
    a.top < b.top + b.height &&
    a.top + a.height > b.top
  );
}

describe('computeStoryGhostKeyframes (M1 Story-Archive ghost arc)', () => {
  it('starts above the story card, avoids .story-title, and centers inside #btn-story-archive on desktop and phone', () => {
    const scenarios: Array<{
      name: string;
      from: StoryGhostRect;
      card: StoryGhostRect;
      to: StoryGhostRect;
      ghostW: number;
      ghostH: number;
    }> = [
      {
        name: 'desktop 1280x800 (penguin)',
        from: { left: 260, top: 682, width: 280, height: 22 },
        card: { left: 240, top: 668, width: 800, height: 112 },
        to: { left: 990, top: 743, width: 38, height: 28 },
        ghostW: 190,
        ghostH: 26,
      },
      {
        name: 'phone 390x844 (penguin)',
        from: { left: 24, top: 602, width: 240, height: 20 },
        card: { left: 10, top: 584, width: 370, height: 240 },
        to: { left: 328, top: 791, width: 38, height: 28 },
        ghostW: 180,
        ghostH: 26,
      },
    ];

    for (const s of scenarios) {
      const { startLeft, startTop, keyframes } = computeStoryGhostKeyframes(
        s.from,
        s.card,
        s.to,
        s.ghostW,
        s.ghostH
      );
      assert.equal(startTop, Math.max(8, s.card.top - 32), `${s.name}: startTop`);
      assert.equal(keyframes.length, 3, `${s.name}: 3-keyframe arc`);

      // No start or mid keyframe should overlap the story title rect
      for (const kf of keyframes.slice(0, 2)) {
        const kfRect: StoryGhostRect = {
          left: startLeft + kf.dx,
          top: startTop + kf.dy,
          width: s.ghostW * kf.scale,
          height: s.ghostH * kf.scale,
        };
        assert.equal(
          rectsOverlap(kfRect, s.from),
          false,
          `${s.name}: keyframe offset ${kf.offset} must clear .story-title`
        );
      }

      // Final keyframe's ghost center lands strictly inside #btn-story-archive
      const last = keyframes[keyframes.length - 1]!;
      const finalCenterX = startLeft + last.dx + s.ghostW * 0.5;
      const finalCenterY = startTop + last.dy + s.ghostH * 0.5;
      assert.ok(
        finalCenterX >= s.to.left &&
          finalCenterX <= s.to.left + s.to.width &&
          finalCenterY >= s.to.top &&
          finalCenterY <= s.to.top + s.to.height,
        `${s.name}: final center (${finalCenterX}, ${finalCenterY}) must land inside Archive box`
      );
    }
  });

  it('falls back to a 2-keyframe straight glide when card.height === 0', () => {
    const from: StoryGhostRect = { left: 100, top: 500, width: 200, height: 22 };
    const card: StoryGhostRect = { left: 0, top: 0, width: 0, height: 0 };
    const to: StoryGhostRect = { left: 900, top: 740, width: 38, height: 28 };
    const { startTop, keyframes } = computeStoryGhostKeyframes(from, card, to, 160, 26);

    assert.equal(startTop, Math.max(8, from.top - 32));
    assert.equal(keyframes.length, 2);
    const last = keyframes[1]!;
    const finalCenterX = from.left + last.dx + 80;
    const finalCenterY = startTop + last.dy + 13;
    assert.ok(finalCenterX >= to.left && finalCenterX <= to.left + to.width);
    assert.ok(finalCenterY >= to.top && finalCenterY <= to.top + to.height);
  });
});
