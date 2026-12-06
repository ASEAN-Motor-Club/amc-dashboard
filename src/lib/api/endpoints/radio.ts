export const radioEndpoints = {
  status: () => '/dashboard/radio/status',
  request: () => '/dashboard/radio/request',
  vote: () => '/dashboard/radio/vote',
  skip: () => '/dashboard/radio/skip',
  queueTrending: () => '/dashboard/radio/queue-trending',
} as const;
