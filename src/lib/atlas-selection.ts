/** Keep selection intent separate from its timeline-dependent visibility. */
export function activeAtlasSelection(
  rememberedId: string | undefined,
  inWindow: ReadonlySet<string>,
): string | undefined {
  return rememberedId && inWindow.has(rememberedId) ? rememberedId : undefined;
}