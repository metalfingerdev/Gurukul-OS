<script lang="ts">
  import { page } from "$app/state";
  import { resolve } from "$app/paths";
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import type { Id } from "#convex/_generated/dataModel.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { dateTime } from "#lib/gurukul/format.js";
  import { useInstitute } from "#lib/gurukul/institute.svelte.js";

  const inst = useInstitute();
  const client = useConvexClient();
  const threadId = $derived(page.params.threadId as Id<"threads">);
  const thread = useQuery(api.messages.queries.get, () => (inst.data ? { instituteId: inst.id, threadId } : "skip"));
  let body = $state("");
  let error = $state("");
  let note = $state("");

  // Opening or receiving a message marks the conversation read
  $effect(() => {
    if (thread.data?.messages.length && inst.data) {
      void client.mutation(api.messages.mutations.markRead, { instituteId: inst.id, threadId }).catch(() => {});
    }
  });
  const send = async (e: SubmitEvent) => {
    e.preventDefault();
    error = "";
    try {
      await client.mutation(api.messages.mutations.send, { instituteId: inst.id, threadId, bodyMd: body });
      body = "";
    } catch (err) {
      error = errorMessage(err);
    }
  };
  const report = async (messageId: Id<"messages">) => {
    const reason = prompt("Why are you reporting this message?");
    if (!reason) return;
    try {
      await client.mutation(api.messages.mutations.report, { instituteId: inst.id, messageId, reason });
      note = "Reported. An owner or admin will look at it.";
    } catch (err) {
      error = errorMessage(err);
    }
  };
</script>

<svelte:head><title>{thread.data?.other ?? "Message"} | GurukulOS</title></svelte:head>

<section class="thread">
  <p><a href={resolve("/i/[instituteId]/messages", { instituteId: inst.id })}>← Messages</a></p>
  {#if thread.error}
    <p role="alert">{errorMessage(thread.error)}</p>
  {:else if thread.data}
    <h1>{thread.data.other}</h1>
    <ul class="chat">
      {#each thread.data.messages as m (m._id)}
        <li class:mine={m.mine}>
          <span>{m.bodyMd}</span>
          <small>{dateTime(m.at, inst.data!.timezone)}</small>
          {#if !m.mine}<button type="button" onclick={() => report(m._id)}>Report</button>{/if}
        </li>
      {/each}
    </ul>
    {#if note}<p role="status">{note}</p>{/if}
    {#if error}<p role="alert">{error}</p>{/if}
    <form class="reply" onsubmit={send}>
      <textarea bind:value={body} required maxlength="3000" rows="2" aria-label="Message" placeholder="Write a message"></textarea>
      <button type="submit">Send</button>
    </form>
  {:else}
    <p class="bone" aria-busy="true">Loading…</p>
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';
  section.thread {
    @apply flex max-w-2xl flex-col gap-3;
    ul.chat { @apply flex flex-col gap-2; li { @apply flex max-w-[85%] flex-col gap-0.5 self-start rounded-2xl border border-border-muted bg-foreground px-3 py-2; span { @apply whitespace-pre-wrap; } small { @apply text-text-muted; } button { @apply self-start text-xs text-text-muted underline; } &.mine { @apply self-end border-primary bg-primary-tint; } } }
    form.reply { @apply flex gap-2; textarea { @apply min-w-0 flex-1; } }
  }
</style>
