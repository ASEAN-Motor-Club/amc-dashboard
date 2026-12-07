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
        return 'Your account is not linked to an AMC player profile yet. If you signed in with Steam, join the AMC Motor Town server at least once. If you signed in with Discord, sign in with Steam to link Discord in Settings or run /verify.';
      case 'not_member':
        return 'Dashboard access requires club membership.';
      case 'error':
        return `Your ${resource} could not be loaded${status ? ` (HTTP ${status})` : ''}. Please try again later.`;
    }
  }
</script>

<div role="alert" data-testid="fetch-error" class="state-error">
  <span>{message()}</span>
  {#if state === 'unauthorized'}
    <a href="/auth/login" data-sveltekit-reload class="ml-2 underline hover:text-white">
      Sign in again
    </a>
  {/if}
</div>
