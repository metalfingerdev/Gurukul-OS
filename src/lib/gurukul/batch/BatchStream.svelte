<script lang="ts">
  import { resolve } from "$app/paths";
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import type { Id } from "#convex/_generated/dataModel.js";
  import MathText from "#lib/gurukul/MathText.svelte";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { dateTime } from "#lib/gurukul/format.js";
  import { useInstitute } from "#lib/gurukul/institute.svelte.js";
  import Pill from "#lib/ui/Pill.svelte";
  import type { Batch } from "./types.js";

  let { batch }: { batch: NonNullable<Batch> } = $props();
  const inst = useInstitute();
  const client = useConvexClient();
  const stream = useQuery(api.stream.queries.list, () => ({ batchId: batch._id }));
  const mine = useQuery(api.office.files.list, () => (inst.data && stream.data?.canPost ? { instituteId: inst.id } : "skip"));

  let body = $state("");
  let kind = $state<"post" | "material">("post");
  let linkUrl = $state("");
  let linkLabel = $state("");
  let fileId = $state<Id<"officeFiles"> | "">("");
  let error = $state("");
  let drafts = $state<Record<string, string>>({});

  const run = async (fn: () => Promise<unknown>) => {
    error = "";
    try {
      await fn();
    } catch (err) {
      error = errorMessage(err);
    }
  };
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    return run(async () => {
      await client.mutation(api.stream.mutations.post, {
        batchId: batch._id,
        kind,
        bodyMd: body,
        links: linkUrl ? [{ label: linkLabel, url: linkUrl }] : undefined,
        officeFileIds: fileId ? [fileId] : undefined,
      });
      body = linkUrl = linkLabel = "";
      fileId = "";
      kind = "post";
    });
  };
  const send = (postId: string, e: SubmitEvent) => {
    e.preventDefault();
    return run(async () => {
      await client.mutation(api.stream.mutations.comment, { postId: postId as Id<"streamPosts">, bodyMd: drafts[postId] ?? "" });
      drafts[postId] = "";
    });
  };
  const label = { post: "Post", material: "Material", announcement: "Announcement" } as const;
</script>

<div class="stream">
  {#if stream.data?.canPost}
    <form class="composer" onsubmit={submit}>
      <textarea bind:value={body} required maxlength="5000" rows="3" placeholder="Share something with the class" aria-label="Post"></textarea>
      <details>
        <summary>Add a link or file</summary>
        <div class="extras">
          <input bind:value={linkUrl} type="url" placeholder="https://" aria-label="Link address" />
          <input bind:value={linkLabel} placeholder="Link name" maxlength="100" aria-label="Link name" />
          <select bind:value={fileId} aria-label="Office file">
            <option value="">No Office file</option>
            {#each mine.data?.own ?? [] as f (f._id)}<option value={f._id}>{f.title}</option>{/each}
          </select>
          {#if fileId}<small>Attached files are shared with the institute (read only).</small>{/if}
        </div>
      </details>
      <div class="row">
        {#if stream.data.canModerate}
          <select bind:value={kind} aria-label="Type"><option value="post">Post</option><option value="material">Material</option></select>
        {/if}
        <button type="submit">Post</button>
      </div>
    </form>
  {/if}
  {#if stream.data?.canModerate}
    <label class="toggle">
      <input
        type="checkbox"
        checked={stream.data.studentsCanPost}
        onchange={(e) => run(() => client.mutation(api.stream.mutations.setStudentsCanPost, { batchId: batch._id, allowed: e.currentTarget.checked }))}
      />
      Students can start posts (they can always comment)
    </label>
  {/if}
  {#if error}<p role="alert">{error}</p>{/if}

  {#if stream.isLoading}
    <p class="bone" aria-busy="true">Loading…</p>
  {:else if stream.error}
    <p role="alert">{errorMessage(stream.error)}</p>
  {:else}
    {#each stream.data?.items ?? [] as p (p.id)}
      <article class="post" class:pinned={p.pinned}>
        <header>
          <b>{p.by}</b>
          <small>{dateTime(p.at, inst.data!.timezone)}</small>
          <Pill tone={p.type === "announcement" ? "warn" : undefined}>{label[p.type]}</Pill>
          {#if p.pinned}<Pill>Pinned</Pill>{/if}
        </header>
        {#if p.title}<h3>{p.title}</h3>{/if}
        <p><MathText text={p.bodyMd} /></p>
        {#if p.links.length || p.files.length}
          <ul class="attach">
            {#each p.links as l (l.url)}<li><a href={l.url} target="_blank" rel="noopener noreferrer">{l.label}</a></li>{/each}
            {#each p.files as f (f.id)}
              <li>
                <a href={resolve("/i/[instituteId]/office/[fileId]", { instituteId: inst.id, fileId: f.id })}>{f.title}</a>
                <small>{f.kind}</small>
              </li>
            {/each}
          </ul>
        {/if}
        {#if p.type !== "announcement"}
          <div class="tools">
            {#if stream.data?.canModerate}
              <button type="button" onclick={() => run(() => client.mutation(api.stream.mutations.pin, { postId: p.id as Id<"streamPosts">, pinned: !p.pinned }))}>
                {p.pinned ? "Unpin" : "Pin"}
              </button>
            {/if}
            {#if p.mine || stream.data?.canModerate}
              <button type="button" onclick={() => run(() => client.mutation(api.stream.mutations.removePost, { postId: p.id as Id<"streamPosts"> }))}>Delete</button>
            {/if}
          </div>
          {#if p.comments.length}
            <ul class="comments">
              {#each p.comments as c (c.id)}
                <li>
                  <b>{c.by}</b> <small>{dateTime(c.at, inst.data!.timezone)}</small>
                  <span><MathText text={c.bodyMd} /></span>
                  {#if c.mine || stream.data?.canModerate}
                    <button type="button" aria-label="Delete comment" onclick={() => run(() => client.mutation(api.stream.mutations.removeComment, { commentId: c.id as Id<"streamComments"> }))}>×</button>
                  {/if}
                </li>
              {/each}
            </ul>
          {/if}
          {#if stream.data?.canComment && !batch.archived}
            <form class="reply" onsubmit={(e) => send(p.id, e)}>
              <input bind:value={drafts[p.id]} required maxlength="2000" placeholder="Add a comment" aria-label="Comment" />
              <button type="submit">Send</button>
            </form>
          {/if}
        {/if}
      </article>
    {:else}
      <p class="empty">Nothing here yet. Posts, materials and announcements for this class appear here.</p>
    {/each}
  {/if}
</div>

<style lang="postcss">
  @reference 'src/app.css';

  .stream {
    @apply flex max-w-2xl flex-col gap-3;

    form.composer {
      @apply flex flex-col gap-2 rounded-xl border border-border-muted bg-foreground p-3;
      textarea { @apply w-full; }
      .extras { @apply mt-2 flex flex-col gap-2; }
      .row { @apply flex items-center justify-between gap-2; }
    }
    label.toggle { @apply flex items-center gap-2 text-sm text-text-muted; }
    article.post {
      @apply flex flex-col gap-2 rounded-xl border border-border-muted bg-foreground p-4;
      &.pinned { @apply border-secondary; }
      header { @apply flex flex-wrap items-center gap-2; small { @apply text-text-muted; } }
      h3 { @apply text-lg font-semibold; }
      ul.attach { @apply flex flex-col gap-1; li { @apply rounded-lg bg-midground px-3 py-2; small { @apply ml-2 text-text-muted; } } }
      .tools { @apply flex gap-3 text-sm; button { @apply min-h-0 border-0 bg-transparent p-0 text-text-muted underline-offset-2 shadow-none hover:underline; } }
      ul.comments { @apply flex flex-col gap-2 border-t border-border-muted pt-2; li { @apply flex flex-wrap items-baseline gap-x-2 text-[0.9375rem]; span { @apply basis-full; } small { @apply text-text-muted; } button { @apply ml-auto min-h-0 border-0 bg-transparent p-0 text-text-muted shadow-none; } } }
      form.reply { @apply flex gap-2; input { @apply min-w-0 flex-1; } }
    }
    p.empty { @apply rounded-xl border border-dashed border-border-muted p-6 text-center text-text-muted; }
  }
</style>
