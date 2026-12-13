<script lang="ts">
  import { resolve } from "$app/paths";
  import Pill from "#lib/ui/Pill.svelte";
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import type { Id } from "#convex/_generated/dataModel.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { dateTime } from "#lib/gurukul/format.js";
  import { hasRole, useInstitute } from "#lib/gurukul/institute.svelte.js";

  const inst = useInstitute();
  const client = useConvexClient();
  const members = useQuery(api.members.queries.list, () => (inst.data ? { instituteId: inst.id } : "skip"));
  const invites = useQuery(api.invites.queries.pending, () => (inst.data ? { instituteId: inst.id } : "skip"));

  let role = $state<"admin" | "educator" | "assistant">("educator");
  let label = $state("");
  let link = $state("");
  let error = $state("");
  const now = Date.now();

  const run = async (fn: () => Promise<unknown>) => {
    error = "";
    try {
      await fn();
    } catch (err) {
      error = errorMessage(err);
    }
  };

  const invite = (e: SubmitEvent) => {
    e.preventDefault();
    void run(async () => {
      const token = await client.mutation(api.invites.mutations.create, { instituteId: inst.id, role, label });
      link = `${location.origin}${resolve("/invite/[token]", { token })}`;
      label = "";
    });
  };
  const revoke = (membershipId: Id<"memberships">) =>
    run(() => client.mutation(api.members.mutations.revoke, { instituteId: inst.id, membershipId }));
  const isStaff = (r: string) => r === "admin" || r === "educator" || r === "assistant";
  const canChange = (r: string) => isStaff(r) && (r !== "admin" ? true : hasRole(inst.data, "owner"));
  const changeRole = (membershipId: Id<"memberships">, role: "admin" | "educator" | "assistant") =>
    run(() => client.mutation(api.members.mutations.changeRole, { instituteId: inst.id, membershipId, role }));
  const cancelInvite = (inviteId: Id<"invites">) =>
    run(() => client.mutation(api.invites.mutations.revoke, { instituteId: inst.id, inviteId }));
</script>

<svelte:head><title>Members | GurukulOS</title></svelte:head>

<section class="members">
  <h1>Members</h1>
  {#if error}<p role="alert">{error}</p>{/if}

  <h2>Invite staff</h2>
  <form onsubmit={invite}>
    <label>Who it's for <input bind:value={label} required maxlength="100" placeholder="Ravi, physics" /></label>
    <label>
      Role
      <select bind:value={role}>
        <option value="educator">Educator</option>
        <option value="assistant">Assistant</option>
        <option value="admin">Admin</option>
      </select>
    </label>
    <button type="submit">Make invite link</button>
  </form>
  {#if link}
    <p>Send this link. It works once, for 7 days.</p>
    <input readonly value={link} />
    <a href={`https://wa.me/?text=${encodeURIComponent(link)}`} target="_blank" rel="noopener">Share on WhatsApp</a>
  {/if}

  <h2>Pending invites</h2>
  <ul>
    {#each (invites.data ?? []).filter((i) => i.expiresAt > now) as i (i._id)}
      <li>
        <b>{i.label}</b> <Pill>{i.role}</Pill>
        <small>Expires {dateTime(i.expiresAt, inst.data!.timezone)}</small>
        <button onclick={() => cancelInvite(i._id)}>Cancel</button>
      </li>
    {:else}
      <li>None</li>
    {/each}
  </ul>

  <h2>People</h2>
  {#if members.isLoading}
    <p class="bone" aria-busy="true">Loading…</p>
  {:else}
    <table>
      <thead><tr><th>Name</th><th>Role</th><th></th></tr></thead>
      <tbody>
        {#each members.data ?? [] as m (m._id)}
          <tr>
            <td>{m.name}</td>
            <td>
              {#if canChange(m.role)}
                <select
                  aria-label="Role of {m.name}"
                  value={m.role}
                  onchange={(e) => changeRole(m._id, e.currentTarget.value as "admin" | "educator" | "assistant")}
                >
                  {#if hasRole(inst.data, "owner")}<option value="admin">admin</option>{/if}
                  <option value="educator">educator</option>
                  <option value="assistant">assistant</option>
                </select>
              {:else}
                {m.role}
              {/if}
            </td>
            <td><button onclick={() => revoke(m._id)}>Remove</button></td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.members {
    @apply flex flex-col gap-3;

    form {
      @apply flex flex-wrap items-end gap-2;
    }
  }
</style>
