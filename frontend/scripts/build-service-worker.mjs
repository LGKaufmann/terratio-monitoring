import { join, relative } from "node:path";
import { readdir, readFile, writeFile } from "node:fs/promises";

const staticFiles = await readdir(".next/static", {
  recursive: true,
  withFileTypes: true,
});
const assets = [
  "/",
  "/manifest.webmanifest",
  "/favicon.ico",
  "/icons/terratio-180.png",
  "/icons/terratio-192.png",
  "/icons/terratio-512.png",
  ...staticFiles
    .filter(file => file.isFile() && !file.name.endsWith(".map"))
    .map(file => `/_next/static/${relative(".next/static", join(file.parentPath, file.name)).split("\\").join("/")}`)
    .sort(),
];

const buildId = (await readFile(".next/BUILD_ID", "utf8")).trim();
const worker = await readFile("scripts/service-worker.js", "utf8");
await writeFile(
  "public/sw.js",
  worker
    .replace('"__BUILD_ID__"', JSON.stringify(buildId))
    .replace('["__ASSETS__"]', JSON.stringify(assets)),
);
