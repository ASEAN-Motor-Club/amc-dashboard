import { describe, expect, it } from 'vitest';
import {
  ALT_DASHBOARD_PAYLOADS,
  BANK_PAYLOAD,
  BANK_PAYLOAD_ALT,
  DASHBOARD_PAYLOADS,
  ME_PAYLOAD,
  OTHER_CHARACTER_CANARY,
  OTHER_PLAYER_CANARY,
} from './dashboard';

describe('dashboard fixtures (CH-U-03)', () => {
  it('CH-U-03 alt payloads are second-character scoped and distinct from defaults', () => {
    for (const [endpoint, alt] of Object.entries(ALT_DASHBOARD_PAYLOADS)) {
      const key = endpoint as keyof typeof DASHBOARD_PAYLOADS;
      expect(alt.character_id, endpoint).toBe(1002);
      expect(alt.character_name, endpoint).toBe('SecondAlt');
      expect(DASHBOARD_PAYLOADS[key], endpoint).not.toEqual(alt);
    }
    expect(BANK_PAYLOAD.balance).not.toBe(BANK_PAYLOAD_ALT.balance);
    expect(ME_PAYLOAD.characters.map((character) => character.id)).toEqual([1001, 1002]);
  });

  it('CH-U-03 the second-character canary appears only in alt payloads', () => {
    expect(OTHER_CHARACTER_CANARY).not.toBe(OTHER_PLAYER_CANARY);
    expect(JSON.stringify({ ...DASHBOARD_PAYLOADS, ME_PAYLOAD })).not.toContain(
      OTHER_CHARACTER_CANARY,
    );
    expect(JSON.stringify(BANK_PAYLOAD_ALT)).toContain(OTHER_CHARACTER_CANARY);
    expect(JSON.stringify(ALT_DASHBOARD_PAYLOADS.jobs)).toContain(OTHER_CHARACTER_CANARY);
  });
});
