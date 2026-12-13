// The institute every page under /i/[instituteId] works in. The layout loads it once; pages read it
// here instead of querying it again.
import { getContext, setContext } from "svelte";
import type { FunctionReturnType } from "convex/server";
import type { api } from "#convex/_generated/api.js";
import type { Id } from "#convex/_generated/dataModel.js";

export type Institute = FunctionReturnType<typeof api.institutes.queries.get>;
export type Role = Institute["myRoles"][number];

type InstituteContext = { readonly id: Id<"institutes">; readonly data: Institute | undefined };

const KEY = Symbol("institute");

export const setInstitute = (value: InstituteContext) => setContext(KEY, value);
export const useInstitute = () => getContext<InstituteContext>(KEY);

/** What this institute calls a class: `one` ("Batch") and `many` ("Batches"). */
export const useLabels = () => {
  const inst = useInstitute();
  return {
    get one() {
      return inst.data?.labels.one ?? "Batch";
    },
    get many() {
      return inst.data?.labels.many ?? "Batches";
    },
  };
};

/** UX only: the Convex functions check roles again. */
export const hasRole = (data: Institute | undefined, ...roles: Role[]) =>
  !!data && data.myRoles.some((r) => roles.includes(r));
