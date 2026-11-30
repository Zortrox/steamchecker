/**
 * Upload a zip to Microsoft Edge Add-ons and submit it for review, using the
 * Edge Add-ons API v1.1 (API key auth).
 *
 *   bun scripts/publish-edge.ts extension-chrome.zip
 *
 * Env: EDGE_PRODUCT_ID, EDGE_CLIENT_ID, EDGE_API_KEY. Optional:
 * EDGE_TEST_EMAIL and EDGE_TEST_PASSWORD (the reviewer test account, filled
 * into store-assets/edge-certification-notes.txt) and RELEASE_VERSION.
 * See docs/publishing.md.
 * https://learn.microsoft.com/microsoft-edge/extensions/update/api/using-addons-api
 */
import { buildEdgeNotes, NOTES_TEMPLATE_PATH } from "./edge-notes.ts";
import { requireEnv } from "./publish-env.ts";

const zipPath = process.argv[2] ?? "extension-chrome.zip";
const env = requireEnv(["EDGE_PRODUCT_ID", "EDGE_CLIENT_ID", "EDGE_API_KEY"]);

const base = `https://api.addons.microsoftedge.microsoft.com/v1/products/${env.EDGE_PRODUCT_ID}/submissions`;
const headers = {
  Authorization: `ApiKey ${env.EDGE_API_KEY}`,
  "X-ClientID": env.EDGE_CLIENT_ID,
};

type Operation = {
  status: string;
  message?: string | null;
  errorCode?: string | null;
  errors?: unknown;
};

/** Start an operation and return its ID from the Location header. */
async function start(url: string, init: RequestInit): Promise<string> {
  const response = await fetch(url, { ...init, headers: { ...headers, ...init.headers } });
  if (response.status !== 202) {
    throw new Error(`${init.method} ${url}: ${response.status} ${await response.text()}`);
  }
  const location = response.headers.get("Location");
  if (!location) throw new Error(`${url}: no operation ID in Location header`);
  return location.split("/").pop()!;
}

/** Poll an operation until it leaves InProgress (up to ~5 minutes). */
async function wait(url: string): Promise<Operation> {
  for (let attempt = 0; attempt < 60; attempt++) {
    const response = await fetch(url, { headers });
    if (!response.ok) {
      throw new Error(`GET ${url}: ${response.status} ${await response.text()}`);
    }
    const operation = (await response.json()) as Operation;
    if (operation.status !== "InProgress") return operation;
    await Bun.sleep(5000);
  }
  throw new Error(`${url}: still in progress after 5 minutes`);
}

function check(step: string, operation: Operation) {
  console.log(`${step}:`, JSON.stringify(operation));
  if (operation.errorCode === "InProgressSubmission") {
    // Edge reviews one submission at a time. The new package stays in the
    // draft, so publishing again after the review finishes picks it up.
    throw new Error(
      "Edge is still reviewing the previous submission, so this one can't be " +
        "published yet. The package is uploaded as a draft. Once Partner Center " +
        "shows the previous version as published, rerun Publish to stores for " +
        "this tag with store 'edge'.",
    );
  }
  if (operation.status !== "Succeeded") {
    throw new Error(`${step} failed: ${operation.message ?? operation.status}`);
  }
}

// Built before uploading so a problem with the notes stops early.
// Edge asks for certification notes on every submission and may fail ones
// without them.
const notes = buildEdgeNotes(await Bun.file(NOTES_TEMPLATE_PATH).text(), {
  version: process.env.RELEASE_VERSION,
  email: process.env.EDGE_TEST_EMAIL,
  password: process.env.EDGE_TEST_PASSWORD,
});
if (!process.env.EDGE_TEST_EMAIL || !process.env.EDGE_TEST_PASSWORD) {
  console.warn("EDGE_TEST_EMAIL or EDGE_TEST_PASSWORD is not set; the notes have no test account.");
}

console.log(`Uploading ${zipPath} to Edge Add-ons product ${env.EDGE_PRODUCT_ID}`);
const uploadId = await start(`${base}/draft/package`, {
  method: "POST",
  headers: { "Content-Type": "application/zip" },
  body: Bun.file(zipPath),
});
check("Upload", await wait(`${base}/draft/package/operations/${uploadId}`));

const publishId = await start(base, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ notes }),
});
check("Publish", await wait(`${base}/operations/${publishId}`));
