// VP1: identity pass-through. The flashcard/MCQ fence→widget transforms from
// vault-site (scripts/lib/{flashcard,mcq}.mjs) are deferred: their generated
// HTML needs matching client JS/CSS not present in cert-study, and the design
// doc leaves reconciling them with cert-study's own P2 engines to a later phase.
// Vault notes render as plain, readable markdown until that reconciliation.
export function transformNote(md: string): string {
  return md;
}
