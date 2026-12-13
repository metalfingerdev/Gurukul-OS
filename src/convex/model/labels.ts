// What an institute calls its classes (ADR-0018). Pure data, so pages can import it too.
export const KINDS = ["coaching", "school", "college", "organization"] as const;
export type InstituteKind = (typeof KINDS)[number];

export const KIND_NAMES: Record<InstituteKind, string> = {
  coaching: "Coaching institute",
  school: "School",
  college: "College",
  organization: "Organization or club",
};

/** The default word for one class and for several, per kind of institute. */
export const PRESETS: Record<InstituteKind, { one: string; many: string }> = {
  coaching: { one: "Batch", many: "Batches" },
  school: { one: "Class", many: "Classes" },
  college: { one: "Course", many: "Courses" },
  organization: { one: "Team", many: "Teams" },
};

export const labelsOf = (i: { kind?: InstituteKind; classLabel?: string; classLabelPlural?: string }) => {
  const preset = PRESETS[i.kind ?? "coaching"];
  return { one: i.classLabel || preset.one, many: i.classLabelPlural || i.classLabel || preset.many };
};
