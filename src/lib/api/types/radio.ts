export interface RadioStatusResponse {
  song_title: string | null;
  requester: string | null;
  listeners: number;
  likes: number;
  dislikes: number;
  queue: Record<string, unknown>[];
}
