export interface RadioNowPlaying {
  playing: boolean;
  song_title: string | null;
  folder: string | null;
  requester: string | null;
  like_count: number;
}

export interface RadioRecentRequest {
  id?: number | null;
  song_title: string;
  song_url?: string | null;
  requester_name: string | null;
  requested_at: string | null;
}

export interface RadioTopLikedTrack {
  song_title: string;
  song_url?: string | null;
  like_count: number;
}

export interface RadioStateResponse {
  online: boolean;
  now_playing: RadioNowPlaying | null;
  listeners: number;
  recent_requests: RadioRecentRequest[];
  top_liked: RadioTopLikedTrack[];
}

export type RadioStatusResponse = RadioStateResponse;

export interface RadioActionResponse {
  status: string;
  title?: string | null;
  song_title?: string | null;
  vote?: string | null;
  like_count?: number | null;
}
