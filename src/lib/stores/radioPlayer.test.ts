import { describe, expect, it } from 'vitest';
import { RADIO_STREAM_URL, RadioPlayer } from './radioPlayer.svelte';

describe('RadioPlayer stream URL', () => {
  it('defaults to the direct Icecast TLS stream on port 8443', () => {
    expect(RADIO_STREAM_URL).toBe('https://radio.aseanmotorclub.com:8443/stream');
    expect(new RadioPlayer().streamUrl).toBe(RADIO_STREAM_URL);
  });
});
