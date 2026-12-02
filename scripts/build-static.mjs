import { cp, mkdir, readdir, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { transformWithEsbuild } from "vite";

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

for (const extension of ["css", "js"]) {
  const directory = join(output, extension);
  for (const name of await readdir(directory)) {
    if (!name.endsWith("." + extension) || name.endsWith(".min.js")) continue;
    const path = join(directory, name);
    const { code } = await transformWithEsbuild(await readFile(path, "utf8"), name, {
      loader: extension,
      minify: true,
      sourcemap: false,
    });
    await writeFile(path, code);
  }
}
