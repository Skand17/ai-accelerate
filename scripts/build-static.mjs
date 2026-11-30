import { cp, mkdir, realpath, rm } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const project = await realpath(fileURLToPath(new URL("../", import.meta.url)));
const output = join(project, "dist");
await mkdir(output, { recursive: true });
if (await realpath(output) !== output || dirname(output) !== project) {
  throw new Error("Expected dist to be inside the website project.");
}
await rm(output, { recursive: true });
await cp(join(project, "static-site"), output, {
  recursive: true,
  filter: path => !["README.md", "node_modules", ".vite"].includes(basename(path)),
});
