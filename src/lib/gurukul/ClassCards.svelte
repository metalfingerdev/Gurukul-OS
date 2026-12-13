<script lang="ts">
  import { resolve } from "$app/paths";
  import { useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { useInstitute, useLabels } from "#lib/gurukul/institute.svelte.js";
  import Avatar from "#lib/ui/Avatar.svelte";
  import EmptyState from "#lib/ui/EmptyState.svelte";
  import Pill from "#lib/ui/Pill.svelte";
  import Skeleton from "#lib/ui/Skeleton.svelte";

  const inst = useInstitute();
  const labels = useLabels();
  const batches = useQuery(api.batches.queries.list, () => (inst.data ? { instituteId: inst.id } : "skip"));
</script>

<section class="cards">
  <h2>Your {labels.many.toLowerCase()}</h2>
  {#if batches.isLoading}
    <Skeleton />
  {:else if batches.error}
    <p role="alert">{errorMessage(batches.error)}</p>
  {:else if !batches.data?.length}
    <EmptyState title="No {labels.many.toLowerCase()} yet">
      {#if inst.data?.myRoles.some((r) => r === "owner" || r === "admin")}Create the first one from the {labels.many} page.{:else}Join one with the code your teacher gave you.{/if}
    </EmptyState>
  {:else}
    <ul>
      {#each batches.data as b (b._id)}
        <li>
          <a href={resolve("/i/[instituteId]/batches/[batchId]", { instituteId: inst.id, batchId: b._id })}>
            <Avatar name={b.name} size="lg" />
            <span class="text">
              <b>{b.name}</b>
              <small>{[b.exam, b.subjects.join(", ")].filter(Boolean).join(": ") || labels.one}</small>
            </span>
            {#if b.waitingForConsent}<Pill tone="warn">Waiting for consent</Pill>{/if}
          </a>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.cards {
    @apply flex flex-col gap-2;

    h2 { @apply font-display text-xl font-semibold; }
    ul { @apply grid gap-3 sm:grid-cols-2 xl:grid-cols-3; }
    a { @apply flex h-full items-center gap-3 rounded-xl border border-border-muted bg-foreground p-4 transition-colors hover:border-primary; }
    .text { @apply flex min-w-0 flex-col; b { @apply truncate text-primary; } small { @apply truncate text-text-muted; } }
  }
</style>
