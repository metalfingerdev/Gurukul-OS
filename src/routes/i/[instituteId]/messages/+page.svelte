<script lang="ts">
  import { goto } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { dateTime } from "#lib/gurukul/format.js";
  import { hasRole, useInstitute } from "#lib/gurukul/institute.svelte.js";
  import Pill from "#lib/ui/Pill.svelte";

  const inst = useInstitute();
  const client = useConvexClient();
  const threads = useQuery(api.messages.queries.list, () => (inst.data ? { instituteId: inst.id } : "skip"));
  const people = useQuery(api.messages.queries.recipients, () => (inst.data ? { instituteId: inst.id } : "skip"));
  const manager = $derived(hasRole(inst.data, "owner", "admin"));
  const reports = useQuery(api.messages.queries.reports, () => (inst.data && manager ? { instituteId: inst.id } : "skip"));

  let to = $state("");
  let body = $state("");
  let error = $state("");
  const start = async (e: SubmitEvent) => {
    e.preventDefault();
    error = "";
    try {
      const threadId = await client.mutation(api.messages.mutations.start, { instituteId: inst.id, toUserId: to, bodyMd: body });
      await goto(resolve("/i/[instituteId]/messages/[threadId]", { instituteId: inst.id, threadId }));
    } catch (err) {
      error = errorMessage(err);
    }
  };
</script>

<svelte:head><title>Messages | GurukulOS</title></svelte:head>

<section class="messages">
  <h1>Messages</h1>
  <form class="new" onsubmit={start}>
    <select bind:value={to} required aria-label="To">
      <option value="">To…</option>
      {#each people.data ?? [] as p (p.userId)}<option value={p.userId}>{p.name} ({p.role})</option>{/each}
    </select>
    <textarea bind:value={body} required maxlength="3000" rows="2" placeholder="Write a message" aria-label="Message"></textarea>
    <button type="submit">Send</button>
  </form>
  {#if !hasRole(inst.data, "owner", "admin", "educator", "assistant")}
    <small>You can message the staff of this institute.</small>
  {/if}
  {#if error}<p role="alert">{error}</p>{/if}

  <ul class="rows">
    {#each threads.data ?? [] as t (t.threadId)}
      <li class:unread={t.unread}>
        <a href={resolve("/i/[instituteId]/messages/[threadId]", { instituteId: inst.id, threadId: t.threadId })}>
          <b>{t.name}</b>
          <small>{t.preview}</small>
        </a>
        {#if t.unread}<Pill tone="warn">New</Pill>{/if}
        <small>{dateTime(t.lastAt, inst.data!.timezone)}</small>
      </li>
    {:else}
      <li class="none">{threads.isLoading ? "Loading…" : "No conversations yet."}</li>
    {/each}
  </ul>

  {#if manager && reports.data?.length}
    <h2>Reported messages</h2>
    <ul class="rows">
      {#each reports.data as r (r._id)}
        <li>
          <a href={resolve("/i/[instituteId]/messages", { instituteId: inst.id })}>
            <b>{r.author}: {r.bodyMd.slice(0, 120)}</b>
            <small>Reported by {r.reporter}: {r.reason}</small>
          </a>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';
  section.messages {
    @apply flex max-w-2xl flex-col gap-3;
    form.new { @apply flex flex-col gap-2 rounded-xl border border-border-muted bg-foreground p-3; }
    ul.rows { @apply flex flex-col gap-2; li { @apply flex items-center gap-2 rounded-xl border border-border-muted bg-foreground px-4 py-3; &.unread { @apply border-secondary; } a { @apply mr-auto flex min-w-0 flex-col; small { @apply truncate text-text-muted; } } &.none { @apply text-text-muted; } } }
  }
</style>
