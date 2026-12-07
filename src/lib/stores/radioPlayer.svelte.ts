export const RADIO_STREAM_URL = 'https://radio.aseanmotorclub.com:8443/stream';

export interface RadioMetadataUpdate {
  songTitle?: string | null;
  requester?: string | null;
  listeners?: number | null;
}

export class RadioPlayer {
  playing = $state(false);
  connecting = $state(false);
  muted = $state(false);
  volume = $state(0.8);
  songTitle = $state<string | null>(null);
  requester = $state<string | null>(null);
  listeners = $state<number | null>(null);
  error = $state<string | null>(null);

  #streamUrl: string;
  #audio: HTMLAudioElement | null = null;

  constructor(streamUrl: string = RADIO_STREAM_URL) {
    this.#streamUrl = streamUrl;
  }

  get streamUrl(): string {
    return this.#streamUrl;
  }

  async play(): Promise<void> {
    this.error = null;
    if (typeof window === 'undefined' || typeof Audio === 'undefined') {
      this.connecting = false;
      this.playing = false;
      this.error = 'Audio playback is unavailable in this environment.';
      return;
    }

    if (!this.#audio) {
      const audio = new Audio(this.#streamUrl);
      audio.preload = 'none';
      audio.volume = this.volume;
      audio.muted = this.muted;
      audio.addEventListener('playing', () => {
        this.connecting = false;
        this.playing = true;
        this.error = null;
      });
      audio.addEventListener('pause', () => {
        this.connecting = false;
        this.playing = false;
      });
      audio.addEventListener('waiting', () => {
        if (this.playing) this.connecting = true;
      });
      audio.addEventListener('error', () => {
        this.connecting = false;
        this.playing = false;
        this.error = 'Unable to connect to AMC Radio stream.';
      });
      this.#audio = audio;
    }

    this.connecting = true;
    try {
      await this.#audio.play();
      this.connecting = false;
      this.playing = true;
    } catch (err) {
      this.connecting = false;
      this.playing = false;
      this.error = err instanceof Error ? err.message : 'Unable to play AMC Radio stream.';
    }
  }

  pause(): void {
    this.connecting = false;
    this.playing = false;
    try {
      this.#audio?.pause();
    } catch {
      // Ignore audio teardown errors in non-browser/test environments.
    }
  }

  async toggle(): Promise<void> {
    if (this.playing || this.connecting) {
      this.pause();
    } else {
      await this.play();
    }
  }

  setVolume(value: number): void {
    const clamped = Math.min(1, Math.max(0, Number.isFinite(value) ? value : this.volume));
    this.volume = clamped;
    if (this.#audio) {
      this.#audio.volume = clamped;
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.#audio) {
      this.#audio.muted = muted;
    }
  }

  updateMetadata(meta: RadioMetadataUpdate): void {
    if (meta.songTitle !== undefined) this.songTitle = meta.songTitle;
    if (meta.requester !== undefined) this.requester = meta.requester;
    if (meta.listeners !== undefined) this.listeners = meta.listeners;
  }
}

export const radioPlayer = new RadioPlayer();
