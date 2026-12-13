<script lang="ts">
  import { goto } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import { useRequireSignIn } from "#lib/auth/requireSignIn.svelte.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { KINDS, KIND_NAMES, PRESETS, type InstituteKind } from "#convex/model/labels.js";

  const auth = useRequireSignIn();
  const client = useConvexClient();
  const me = useQuery(api.profiles.queries.me, () => (auth.isAuthenticated ? {} : "skip"));
  $effect(() => {
    if (me.data && !me.data.profile) void goto(resolve("/profile"), { replaceState: true });
  });

  let name = $state("");
  let country = $state("IN");
  let timezone = $state("Asia/Kolkata");
  let currency = $state("INR");
  let defaultLocale = $state<"en" | "hi">("en");
  let examFocus = $state<"jee" | "neet" | "boards" | "other">("jee");
  let kind = $state<InstituteKind>("coaching");
  let classLabel = $state("");
  let classLabelPlural = $state("");
  let error = $state("");

  const create = async (e: SubmitEvent) => {
    e.preventDefault();
    error = "";
    try {
      const instituteId = await client.mutation(api.institutes.mutations.create, {
        name,
        country,
        timezone,
        currency,
        defaultLocale,
        examFocus,
        kind,
        classLabel: classLabel || undefined,
        classLabelPlural: classLabelPlural || undefined,
      });
      await goto(resolve("/i/[instituteId]", { instituteId }));
    } catch (err) {
      error = errorMessage(err);
    }
  };
</script>

<svelte:head><title>New institute | GurukulOS</title></svelte:head>

<section class="new-institute">
  <h1>Create an institute</h1>
  <form onsubmit={create}>
    <label>
      What kind of place is it?
      <select bind:value={kind}>
        {#each KINDS as k (k)}<option value={k}>{KIND_NAMES[k]}</option>{/each}
      </select>
    </label>
    <label>
      What do you call one group of learners? (one / many)
      <span class="pair">
        <input bind:value={classLabel} maxlength="30" placeholder={PRESETS[kind].one} aria-label="Singular" />
        <input bind:value={classLabelPlural} maxlength="30" placeholder={PRESETS[kind].many} aria-label="Plural" />
      </span>
    </label>
    <label>Name <input bind:value={name} required minlength="2" maxlength="100" /></label>
    <label>Country (2 letters) <input bind:value={country} required maxlength="2" /></label>
    <label>Timezone <input bind:value={timezone} required /></label>
    <label>Currency (3 letters) <input bind:value={currency} required maxlength="3" /></label>
    <label>
      Default language
      <select bind:value={defaultLocale}>
        <option value="en">English</option>
        <option value="hi">Hindi</option>
      </select>
    </label>
    <label>
      Exam focus
      <select bind:value={examFocus}>
        <option value="jee">JEE</option>
        <option value="neet">NEET</option>
        <option value="boards">Boards</option>
        <option value="other">Other</option>
      </select>
    </label>
    <small>The country can't be changed later: it decides the privacy rules your institute follows.</small>
    {#if error}<p role="alert">{error}</p>{/if}
    <button type="submit">Create</button>
  </form>
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.new-institute {
    @apply mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 pt-7 pb-16 sm:px-6 sm:pt-10;

    form {
      @apply flex max-w-md flex-col gap-2;

      :global(.pair) {
        @apply flex gap-2;
      }
    }
  }
</style>
