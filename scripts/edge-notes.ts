/**
 * Builds the Edge "Notes for certification" from the template in
 * store-assets/edge-certification-notes.txt. The reviewer test account comes
 * from secrets (EDGE_TEST_EMAIL, EDGE_TEST_PASSWORD) so it stays out of the repo.
 */

/** Edge rejects certification notes longer than this. */
export const EDGE_NOTES_LIMIT = 2000;

export const NOTES_TEMPLATE_PATH = "store-assets/edge-certification-notes.txt";

export function buildEdgeNotes(
  template: string,
  values: { version?: string; email?: string; password?: string },
): string {
  const notes = template
    .split("{{TEST_EMAIL}}")
    .join(values.email || "(not provided, please contact the developer)")
    .split("{{TEST_PASSWORD}}")
    .join(values.password || "(not provided)")
    .trim();
  const withVersion = values.version ? `Release ${values.version}.\n\n${notes}` : notes;
  if (withVersion.length > EDGE_NOTES_LIMIT) {
    throw new Error(
      `Edge certification notes are ${withVersion.length} characters; the limit is ${EDGE_NOTES_LIMIT}. ` +
        `Shorten ${NOTES_TEMPLATE_PATH}.`,
    );
  }
  return withVersion;
}
