import { afterEach, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { handleGlobalKeyDown, type KeyboardHost } from '../../ts/app/keyboard.js';

const body = { id: 'body' };
let savedDocument: PropertyDescriptor | undefined;

/** Presses a key on the landing page and returns what the app was asked to do. */
function press(key: string, passportOpen: boolean): string[] {
  const calls: string[] = [];
  const host = {
    screensaverActive: false,
    isQuickTourOpen: () => false,
    isSettingsOpen: () => false,
    isShortcutsOpen: () => false,
    startScreensaver: () => void calls.push('highlights'),
    passportWiring: {
      // Like the real one: the open Passport lets `V` through.
      handleGlobalKey: () => false,
      passportModal: { isOpen: () => passportOpen },
      openPassport: () => void calls.push('passport'),
    },
    overlays: { isGuideOpen: () => false, isGeminiOpen: () => false },
    dom: { welcomeOverlay: { classList: { contains: () => false } } },
  } as unknown as KeyboardHost;
  handleGlobalKeyDown(host, { key, target: body, preventDefault: () => {} } as unknown as KeyboardEvent);
  return calls;
}

describe('V on the landing page', () => {
  beforeEach(() => {
    savedDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
    Object.defineProperty(globalThis, 'document', { value: { body, activeElement: body }, configurable: true });
  });
  afterEach(() => {
    if (savedDocument) Object.defineProperty(globalThis, 'document', savedDocument);
    else delete (globalThis as { document?: unknown }).document;
  });

  it('starts Episode Highlights while the Passport is closed', () => {
    for (const key of ['v', 'V']) assert.deepEqual(press(key, false), ['highlights'], key);
  });

  it('does not start Episode Highlights behind the open Passport', () => {
    for (const key of ['v', 'V']) assert.deepEqual(press(key, true), [], `${key} with the Passport open`);
  });
});
