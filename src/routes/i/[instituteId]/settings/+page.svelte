<script lang="ts">
  import { useConvexClient } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { KINDS, KIND_NAMES, PRESETS, type InstituteKind } from "#convex/model/labels.js";
  import { useInstitute } from "#lib/gurukul/institute.svelte.js";

  const inst = useInstitute();
  const client = useConvexClient();

  let form = $state({
    name: "",
    timezone: "",
    currency: "",
    defaultLocale: "en" as "en" | "hi",
    examFocus: "jee" as "jee" | "neet" | "boards" | "other",
    upiId: "",
    kind: "coaching" as InstituteKind,
    classLabel: "",
    classLabelPlural: "",
  });
  let loaded = $state(false);
  let message = $state("");

  $effect(() => {
    const d = inst.data;
    if (loaded || !d) return;
    form = {
      name: d.name,
      timezone: d.timezone,
      currency: d.currency,
      defaultLocale: d.defaultLocale,
      examFocus: d.examFocus,
      upiId: d.upiId ?? "",
      kind: d.kind,
      classLabel: d.classLabel ?? "",
      classLabelPlural: d.classLabelPlural ?? "",
    };
    loaded = true;
  });

  const save = async (e: SubmitEvent) => {
    e.preventDefault();
    message = "";
    try {
      await client.mutation(api.institutes.mutations.updateSettings, { instituteId: inst.id, ...form, classLabel: form.classLabel || undefined, classLabelPlural: form.classLabelPlural || undefined });
      message = "Saved";
    } catch (err) {
      message = errorMessage(err);
    }
  };
</script>

<svelte:head><title>Settings | GurukulOS</title></svelte:head>

<section class="settings">
  <h1>Settings</h1>
  <p>Country: {inst.data?.country} (privacy rules: {inst.data?.compliance.id}, minors are under {inst.data?.compliance.minorAgeThreshold})</p>
  <form onsubmit={save}>
    <label>Name <input bind:value={form.name} required /></label>
    <label>
      Kind
      <select bind:value={form.kind}>
        {#each KINDS as k (k)}<option value={k}>{KIND_NAMES[k]}</option>{/each}
      </select>
    </label>
    <label>
      What you call a group of learners (one / many)
      <span class="pair">
        <input bind:value={form.classLabel} maxlength="30" placeholder={PRESETS[form.kind].one} aria-label="Singular" />
        <input bind:value={form.classLabelPlural} maxlength="30" placeholder={PRESETS[form.kind].many} aria-label="Plural" />
      </span>
    </label>
    <label>Timezone <input bind:value={form.timezone} required /></label>
    <label>Currency <input bind:value={form.currency} required maxlength="3" /></label>
    <label>
      Default language
      <select bind:value={form.defaultLocale}>
        <option value="en">English</option>
        <option value="hi">Hindi</option>
      </select>
    </label>
    <label>
      Exam focus
      <select bind:value={form.examFocus}>
        <option value="jee">JEE</option>
        <option value="neet">NEET</option>
        <option value="boards">Boards</option>
        <option value="other">Other</option>
      </select>
    </label>
    <label>Institute UPI ID (fees are paid straight to it) <input bind:value={form.upiId} placeholder="name@bank" /></label>
    {#if message}<p role="status">{message}</p>{/if}
    <button type="submit">Save</button>
  </form>
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.settings {
    @apply flex flex-col gap-3;

    form {
      @apply flex max-w-md flex-col gap-2;

      :global(.pair) {
        @apply flex gap-2;
      }
    }
  }
</style>
