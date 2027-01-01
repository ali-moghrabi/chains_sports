// Builds a static copy in "out" that works from any folder: asset paths become
// relative, and "_next" is renamed because some hosts reserve "_" names.
import { spawnSync } from "node:child_process";
import { readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

const root = "out";

// The dashboard, the product, checkout and order pages and the cart's price check need the server, so they step aside while the static copy is built.
const aside = [
  ["app/(admin)", "app/_admin"],
  ["app/(root)/shop", "app/(root)/_shop"],
  ["app/(root)/product", "app/(root)/_product"],
  ["app/(root)/checkout", "app/(root)/_checkout"],
  ["app/(root)/orders", "app/(root)/_orders"],
  ["app/api", "app/_api"],
  ["proxy.ts", "_proxy.ts"],
];
for (const [from, to] of aside) await rename(from, to);
let build;
try {
  build = spawnSync("npx next build", {
    shell: true,
    stdio: "inherit",
    env: { ...process.env, PREVIEW: "1" },
  });
} finally {
  for (const [from, to] of aside) await rename(to, from);
}
if (build.status !== 0) process.exit(build.status ?? 1);

await rm(join(root, "assets"), { recursive: true, force: true });
await rename(join(root, "_next"), join(root, "assets"));

for (const entry of await readdir(root, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || !/\.(html|js|css|txt)$/.test(entry.name)) continue;
  const file = join(entry.parentPath, entry.name);
  const text = await readFile(file, "utf8");
  const next = text
    .replaceAll("\\/_next\\/", "\\/assets\\/")
    .replace(/(\\?")\/_next\//g, "$1./assets/")
    .replaceAll("/_next/", "/assets/")
    .replace(/(\\?")\/(hero|auth)\//g, "$1./$2/");
  if (next !== text) await writeFile(file, next);
}
