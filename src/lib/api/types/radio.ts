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

export interface RadioQueuedSong {
  position: number;
  song_title: string;
  song_url?: string | null;
  requester_name: string | null;
}

export interface RadioStateResponse {
  online: boolean;
  now_playing: RadioNowPlaying | null;
  listeners: number;
  queued_songs?: RadioQueuedSong[];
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

export type RadioBlockedReason = 'now_playing' | 'recently_queued' | 'radio_offline' | null;

export interface RadioUserRequest {
  id?: number | null;
  song_title: string;
  song_url?: string | null;
  requester_name: string | null;
  requested_at: string | null;
  can_rerequest: boolean;
  blocked_reason?: RadioBlockedReason | string | null;
}

export interface RadioUserRequestsResponse {
  online: boolean;
  requests: RadioUserRequest[];
}

export interface RadioPlaylistSummary {
  id: number;
  discord_id?: string | null;
  author_name?: string | null;
  name: string;
  song_count: number;
  created_at?: string | null;
}

export interface RadioPlaylistsListResponse {
  online: boolean;
  my_playlists: RadioPlaylistSummary[];
  community_playlists: RadioPlaylistSummary[];
  play_cap: number;
}

export interface RadioPlaylistSong {
  id: number;
  playlist_id: number;
  song_query: string;
  song_title: string;
  position: number;
  added_at?: string | null;
}

export interface RadioPlaylistDetailResponse {
  playlist: RadioPlaylistSummary;
  songs: RadioPlaylistSong[];
  is_owner: boolean;
  play_cap: number;
}

export interface RadioPlaylistPlayResponse {
  ok: boolean;
  playlist: string;
  total: number;
  queued: number;
}

export interface RadioPlaylistMutationResponse {
  ok: boolean;
  playlist?: RadioPlaylistSummary | null;
  song?: RadioPlaylistSong | null;
  songs?: RadioPlaylistSong[] | null;
  removed?: number | null;
}
