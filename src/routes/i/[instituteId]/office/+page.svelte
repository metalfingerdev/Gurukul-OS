<script lang="ts">
  import { goto } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import Pill from "#lib/ui/Pill.svelte";
  import { useInstitute } from "#lib/gurukul/institute.svelte.js";

  type Kind = "doc" | "sheet" | "slides" | "note" | "calendar";
  const APPS: { kind: Kind; name: string; blurb: string; icon: string }[] = [
    { kind: "doc", name: "Document", blurb: "Write and format text", icon: "📄" },
    { kind: "sheet", name: "Spreadsheet", blurb: "Grid with formulas", icon: "📊" },
    { kind: "slides", name: "Presentation", blurb: "Slides you can present", icon: "🖼️" },
    { kind: "note", name: "Note", blurb: "A quick plain note", icon: "🗒️" },
    { kind: "calendar", name: "Calendar", blurb: "Events by day", icon: "📅" },
  ];
  const icon = (k: Kind) => APPS.find((a) => a.kind === k)!.icon;

  const inst = useInstitute();
  const client = useConvexClient();
  const files = useQuery(api.office.files.list, () => (inst.data ? { instituteId: inst.id } : "skip"));
  let error = $state("");

  const create = async (kind: Kind, name: string) => {
    error = "";
    try {
      const fileId = await client.mutation(api.office.files.create, { instituteId: inst.id, kind, title: `Untitled ${name.toLowerCase()}` });
      await goto(resolve("/i/[instituteId]/office/[fileId]", { instituteId: inst.id, fileId }));
    } catch (err) {
      error = errorMessage(err);
    }
  };
</script>

<svelte:head><title>Office | GurukulOS</title></svelte:head>

<section class="office">
  <h1>Office</h1>
  <div class="apps">
    {#each APPS as a (a.kind)}
      <button type="button" onclick={() => create(a.kind, a.name)}>
        <span aria-hidden="true">{a.icon}</span>
        <b>New {a.name.toLowerCase()}</b>
        <small>{a.blurb}</small>
      </button>
    {/each}
  </div>
  {#if error}<p role="alert">{error}</p>{/if}

  {#snippet group(title: string, rows: NonNullable<typeof files.data>["own"])}
    <h2>{title}</h2>
    <ul class="files">
      {#each rows as f (f._id)}
        <li>
          <span aria-hidden="true">{icon(f.kind)}</span>
          <a href={resolve("/i/[instituteId]/office/[fileId]", { instituteId: inst.id, fileId: f._id })}>{f.title}</a>
          {#if f.shared}<Pill>Shared</Pill>{/if}
          <small>{new Date(f.updatedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</small>
        </li>
      {:else}
        <li class="none">Nothing here yet.</li>
      {/each}
    </ul>
  {/snippet}

  {#if files.isLoading}
    <p class="bone" aria-busy="true">Loading…</p>
  {:else if files.error}
    <p role="alert">{errorMessage(files.error)}</p>
  {:else if files.data}
    {@render group("My files", files.data.own)}
    {#if files.data.shared.length}{@render group("Shared with the institute", files.data.shared)}{/if}
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.office {
    @apply flex flex-col gap-3;
    .apps { @apply grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5; }
    .apps button { @apply flex flex-col items-start gap-1 rounded-xl border border-border-muted bg-foreground p-4 text-left transition-colors hover:border-primary; span { @apply text-3xl; } b { @apply text-primary; } small { @apply text-text-muted; } }
    ul.files { @apply flex flex-col gap-1; li { @apply flex items-center gap-2 rounded-lg border border-border-muted bg-foreground px-3 py-2.5; a { @apply font-medium; } small { @apply ml-auto text-text-muted; } &.none { @apply text-text-muted; } } }
  }
</style>
