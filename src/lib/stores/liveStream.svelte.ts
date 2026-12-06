import { SvelteDate } from 'svelte/reactivity';
import type { DashboardStreamSnapshot } from '$lib/api/types/events';

export type LiveStreamState = 'connected' | 'connecting' | 'degraded' | 'closed';

export interface LiveNotificationItem {
  id: string;
  timestamp: string;
  payload: Record<string, unknown>;
}

export interface EventSourceLike {
  onopen: ((ev: Event) => unknown) | null;
  onmessage: ((ev: MessageEvent) => unknown) | null;
  onerror: ((ev: Event) => unknown) | null;
  addEventListener(type: string, listener: (ev: MessageEvent) => void): void;
  close(): void;
}

export type EventSourceFactory = (url: string) => EventSourceLike;

const RETRY_DELAYS_MS = [1_000, 2_000, 5_000, 15_000, 30_000] as const;
const MAX_NOTIFICATIONS = 20;

export class LiveStreamStore {
  status = $state<LiveStreamState>('closed');
  activeRescueCount = $state<number>(0);
  activeEventCount = $state<number>(0);
  characterName = $state<string | null>(null);
  characterGuid = $state<string | null>(null);
  lastTimestamp = $state<string | null>(null);
  notifications = $state<LiveNotificationItem[]>([]);
  unreadCount = $state<number>(0);
  reconnectAttempts = $state<number>(0);
  error = $state<string | null>(null);

  #source: EventSourceLike | null = null;
  #retryTimer: ReturnType<typeof setTimeout> | null = null;
  #disposed = false;
  #attempt = 0;
  #currentGuid: string | null = null;
  #factory: EventSourceFactory | null;

  constructor(factory: EventSourceFactory | null = null) {
    this.#factory = factory;
  }

  connect(characterGuid: string | null = null): void {
    if (
      !this.#disposed &&
      this.#currentGuid === characterGuid &&
      (this.status === 'connected' || this.status === 'connecting')
    ) {
      return;
    }
    this.#disposed = false;
    this.#currentGuid = characterGuid;
    this.#clearTimer();
    this.#closeSource();
    this.#attempt = 0;
    this.reconnectAttempts = 0;
    this.error = null;
    this.#openStream();
  }

  reconnect(): void {
    this.connect(this.#currentGuid);
  }

  disconnect(): void {
    this.#disposed = true;
    this.#clearTimer();
    this.#closeSource();
    this.status = 'closed';
  }

  markNotificationsRead(): void {
    this.unreadCount = 0;
  }

  #buildUrl(): string {
    if (!this.#currentGuid) return '/stream';
    return `/stream?character_guid=${encodeURIComponent(this.#currentGuid)}`;
  }

  #createEventSource(url: string): EventSourceLike | null {
    if (this.#factory) return this.#factory(url);
    if (typeof window === 'undefined' || typeof EventSource === 'undefined') {
      return null;
    }
    return new EventSource(url);
  }

  #openStream(): void {
    if (this.#disposed) return;

    const source = this.#createEventSource(this.#buildUrl());
    if (!source) {
      this.status = 'closed';
      return;
    }

    this.status = 'connecting';
    this.#source = source;

    source.onopen = () => {
      if (this.#disposed) return;
      this.#attempt = 0;
      this.reconnectAttempts = 0;
      this.status = 'connected';
      this.error = null;
    };

    source.addEventListener('snapshot', (ev) => {
      this.#handleSnapshotFrame(ev.data);
    });

    source.addEventListener('update', (ev) => {
      this.#handleUpdateFrame(ev.data, ev.lastEventId);
    });

    source.addEventListener('keepalive', (ev) => {
      this.#handleKeepaliveFrame(ev.data);
    });

    source.onmessage = (ev) => {
      this.#handleUpdateFrame(ev.data, ev.lastEventId);
    };

    source.onerror = () => {
      this.#closeSource();
      if (this.#disposed) return;

      if (this.#attempt < RETRY_DELAYS_MS.length) {
        const delay = RETRY_DELAYS_MS[this.#attempt] ?? 30_000;
        this.#attempt += 1;
        this.reconnectAttempts = this.#attempt;
        this.status = 'degraded';
        this.error = 'Reconnecting to live updates…';
        this.#retryTimer = setTimeout(() => {
          this.#openStream();
        }, delay);
      } else {
        this.status = 'degraded';
        this.error = 'Live updates disconnected.';
      }
    };
  }

  #applyCounts(snapshot: Partial<DashboardStreamSnapshot>): void {
    if (typeof snapshot.active_rescue_count === 'number') {
      this.activeRescueCount = snapshot.active_rescue_count;
    }
    if (typeof snapshot.active_event_count === 'number') {
      this.activeEventCount = snapshot.active_event_count;
    }
    if (snapshot.character_name !== undefined) {
      this.characterName = snapshot.character_name;
    }
    if (snapshot.character_guid !== undefined) {
      this.characterGuid = snapshot.character_guid;
    }
    if (typeof snapshot.timestamp === 'string') {
      this.lastTimestamp = snapshot.timestamp;
    }
  }

  #handleSnapshotFrame(raw: string): void {
    try {
      const data = JSON.parse(raw) as DashboardStreamSnapshot;
      this.#applyCounts(data);
      this.status = 'connected';
      this.error = null;
    } catch {
      // Ignore malformed SSE payload.
    }
  }

  #handleUpdateFrame(raw: string, lastEventId?: string): void {
    try {
      const data = JSON.parse(raw) as DashboardStreamSnapshot;
      this.#applyCounts(data);
      this.status = 'connected';
      this.error = null;
      if (data.event && typeof data.event === 'object') {
        const item: LiveNotificationItem = {
          id: lastEventId || `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: data.timestamp || new SvelteDate().toISOString(),
          payload: data.event,
        };
        this.notifications = [item, ...this.notifications].slice(0, MAX_NOTIFICATIONS);
        this.unreadCount += 1;
      }
    } catch {
      // Ignore malformed SSE payload.
    }
  }

  #handleKeepaliveFrame(raw: string): void {
    try {
      const data = JSON.parse(raw) as Partial<DashboardStreamSnapshot>;
      this.#applyCounts(data);
      this.status = 'connected';
      this.error = null;
    } catch {
      // Ignore malformed keepalive payload.
    }
  }

  #clearTimer(): void {
    if (this.#retryTimer !== null) {
      clearTimeout(this.#retryTimer);
      this.#retryTimer = null;
    }
  }

  #closeSource(): void {
    if (this.#source) {
      try {
        this.#source.close();
      } catch {
        // Ignore teardown errors in non-browser/test environments.
      }
      this.#source = null;
    }
  }
}

export const liveStream = new LiveStreamStore();
