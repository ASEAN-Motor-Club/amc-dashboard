<script lang="ts">
  /** One shared typed error surface; never prints backend error dumps or JWTs. */
  type FetchState = 'unauthorized' | 'not_linked' | 'not_member' | 'error';

  let {
    state,
    status,
    resource = 'data',
  }: { state: FetchState; status?: number; resource?: string } = $props();

  function message(): string {
    switch (state) {
      case 'unauthorized':
        return `Sign in to view your ${resource}.`;
      case 'not_linked':
        return 'Your Discord account is not linked to a player yet.';
      case 'not_member':
        return 'Dashboard access requires club membership.';
      case 'error':
        return `Your ${resource} could not be loaded${status ? ` (HTTP ${status})` : ''}. Please try again later.`;
    }
  }
</script>

<p role="alert" data-testid="fetch-error" class="state-error">
  {message()}
</p>
