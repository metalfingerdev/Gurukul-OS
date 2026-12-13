<script lang="ts">
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import { dateTime } from "#lib/gurukul/format.js";
  import { useInstitute } from "#lib/gurukul/institute.svelte.js";

  const inst = useInstitute();
  const client = useConvexClient();
  const list = useQuery(api.notifications.queries.list, () => (inst.data ? { instituteId: inst.id } : "skip"));
</script>

<svelte:head><title>Notifications | GurukulOS</title></svelte:head>

<section class="notes">
  <h1>Notifications</h1>
  {#if list.data?.unread}
    <p><button type="button" onclick={() => client.mutation(api.notifications.mutations.markAllRead, { instituteId: inst.id })}>Mark all read</button></p>
  {/if}
  <ul class="rows">
    {#each list.data?.items ?? [] as n (n._id)}
      <li class:unread={!n.read}>
        <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the link is an in-app path built by the server -->
        <a href={n.link}><b>{n.title}</b><small>{dateTime(n.at, inst.data!.timezone)}</small></a>
      </li>
    {:else}
      <li class="none">{list.isLoading ? "Loading…" : "Nothing new."}</li>
    {/each}
  </ul>
</section>

<style lang="postcss">
  @reference 'src/app.css';
  section.notes { @apply flex max-w-2xl flex-col gap-3; ul.rows { @apply flex flex-col gap-2; li { @apply rounded-xl border border-border-muted bg-foreground px-4 py-3; &.unread { @apply border-secondary; } a { @apply flex flex-col; small { @apply text-text-muted; } } &.none { @apply text-text-muted; } } } }
</style>
