<script lang="ts">
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { resolve } from "$app/paths";
  import { onDestroy } from "svelte";
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import type { Id } from "#convex/_generated/dataModel.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { useInstitute } from "#lib/gurukul/institute.svelte.js";
  import DocEditor from "#lib/office/DocEditor.svelte";
  import SheetEditor from "#lib/office/SheetEditor.svelte";
  import SlidesEditor from "#lib/office/SlidesEditor.svelte";
  import NoteEditor from "#lib/office/NoteEditor.svelte";
  import CalendarEditor from "#lib/office/CalendarEditor.svelte";

  const inst = useInstitute();
  const client = useConvexClient();
  const fileId = $derived(page.params.fileId as Id<"officeFiles">);
  const file = useQuery(api.office.files.get, () => (inst.data ? { instituteId: inst.id, fileId } : "skip"));

  let status = $state<"saved" | "saving" | "error">("saved");
  let error = $state("");
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: { title?: string; content?: string } = {};

  // Editors keep their own copy while you type; this only sends it, a moment after you stop
  const flush = async () => {
    const body = pending;
    pending = {};
    if (!Object.keys(body).length) return;
    try {
      await client.mutation(api.office.files.save, { instituteId: inst.id, fileId, ...body });
      status = "saved";
    } catch (err) {
      pending = { ...body, ...pending };
      error = errorMessage(err);
      status = "error";
    }
  };
  const queue = (patch: { title?: string; content?: string }) => {
    pending = { ...pending, ...patch };
    status = "saving";
    clearTimeout(timer);
    timer = setTimeout(flush, 700);
  };
  onDestroy(() => {
    clearTimeout(timer);
    void flush();
  });

  const run = async (fn: () => Promise<unknown>) => {
    error = "";
    try {
      await fn();
    } catch (err) {
      error = errorMessage(err);
    }
  };
  const remove = () =>
    run(async () => {
      if (!confirm("Delete this file for good?")) return;
      pending = {};
      await client.mutation(api.office.files.remove, { instituteId: inst.id, fileId });
      await goto(resolve("/i/[instituteId]/office", { instituteId: inst.id }));
    });
</script>

<svelte:head><title>{file.data?.title ?? "File"} | GurukulOS</title></svelte:head>

<section class="file">
  <p><a href={resolve("/i/[instituteId]/office", { instituteId: inst.id })}>← Office</a></p>
  {#if file.isLoading}
    <h1 class="bone">Loading</h1>
  {:else if file.error}
    <p role="alert">{errorMessage(file.error)}</p>
  {:else if file.data}
    {@const f = file.data}
    <div class="top">
      {#if f.mine}
        <input class="title" aria-label="Title" value={f.title} maxlength="120" oninput={(e) => queue({ title: e.currentTarget.value })} />
        <span class="state" role="status">{status === "saving" ? "Saving…" : status === "error" ? "Not saved" : "Saved"}</span>
        <button type="button" onclick={() => run(() => client.mutation(api.office.files.setShared, { instituteId: inst.id, fileId, shared: !f.shared }))}>
          {f.shared ? "Stop sharing" : "Share"}
        </button>
        <button type="button" onclick={remove}>Delete</button>
      {:else}
        <h1>{f.title}</h1>
        <span class="state">Read only</span>
      {/if}
    </div>
    {#if error}<p role="alert">{error}</p>{/if}

    {#key f._id}
      {#if f.kind === "doc"}
        <DocEditor content={f.content} readonly={!f.mine} onchange={(content) => queue({ content })} />
      {:else if f.kind === "sheet"}
        <SheetEditor content={f.content} readonly={!f.mine} onchange={(content) => queue({ content })} />
      {:else if f.kind === "slides"}
        <SlidesEditor content={f.content} readonly={!f.mine} onchange={(content) => queue({ content })} />
      {:else if f.kind === "note"}
        <NoteEditor content={f.content} readonly={!f.mine} onchange={(content) => queue({ content })} />
      {:else}
        <CalendarEditor content={f.content} readonly={!f.mine} onchange={(content) => queue({ content })} />
      {/if}
    {/key}
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.file {
    @apply flex flex-col gap-3;
    .top { @apply flex flex-wrap items-center gap-2; }
    input.title { @apply min-w-0 flex-1 font-display text-xl font-bold; }
    .state { @apply text-sm text-text-muted; }
  }
</style>
