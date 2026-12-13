<script lang="ts">
  import { goto } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import Pill from "#lib/ui/Pill.svelte";
  import { hasRole, useInstitute, useLabels } from "#lib/gurukul/institute.svelte.js";

  const inst = useInstitute();
  const labels = useLabels();
  const client = useConvexClient();
  let showArchived = $state(false);
  const batches = useQuery(api.batches.queries.list, () =>
    inst.data ? { instituteId: inst.id, includeArchived: showArchived } : "skip",
  );
  const canCreate = $derived(hasRole(inst.data, "owner", "admin"));

  let name = $state("");
  let exam = $state("");
  let subjects = $state("");
  let error = $state("");

  const create = async (e: SubmitEvent) => {
    e.preventDefault();
    error = "";
    try {
      const batchId = await client.mutation(api.batches.mutations.create, {
        instituteId: inst.id,
        name,
        exam: exam || undefined,
        subjects: subjects.split(","),
      });
      await goto(resolve("/i/[instituteId]/batches/[batchId]", { instituteId: inst.id, batchId }));
    } catch (err) {
      error = errorMessage(err);
    }
  };
</script>

<svelte:head><title>{labels.many} | GurukulOS</title></svelte:head>

<section class="batches">
  <h1>{labels.many}</h1>
  {#if canCreate}
    <label><input type="checkbox" bind:checked={showArchived} /> Show archived</label>
  {/if}

  {#if batches.isLoading}
    <p class="bone" aria-busy="true">Loading…</p>
  {:else if batches.error}
    <p role="alert">{errorMessage(batches.error)}</p>
  {:else}
    <ul>
      {#each batches.data ?? [] as b (b._id)}
        <li>
          {#if b.waitingForConsent}
            <b>{b.name}</b> <Pill tone="warn">Waiting for parent consent</Pill>
          {:else}
            <a href={resolve("/i/[instituteId]/batches/[batchId]", { instituteId: inst.id, batchId: b._id })}>{b.name}</a>
          {/if}
          {#if b.archived}<Pill>Archived</Pill>{/if}
          <small>{[b.exam, b.subjects.join(", ")].filter(Boolean).join(": ")}</small>
        </li>
      {:else}
        <li>No {labels.many.toLowerCase()} yet.</li>
      {/each}
    </ul>
  {/if}

  {#if canCreate}
    <h2>New {labels.one.toLowerCase()}</h2>
    <form onsubmit={create}>
      <label>Name <input bind:value={name} required maxlength="100" placeholder="JEE 2028 Morning" /></label>
      <label>Exam or programme (optional) <input bind:value={exam} maxlength="50" /></label>
      <label>Subjects (comma separated) <input bind:value={subjects} /></label>
      {#if error}<p role="alert">{error}</p>{/if}
      <button type="submit">Create</button>
    </form>
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.batches {
    @apply flex flex-col gap-3;

    form {
      @apply flex max-w-md flex-col gap-2;
    }
  }
</style>
