import { unlink } from "node:fs/promises";

export async function deleteFile(path: string | null) {
  if (path === null) {
    return;
  }

  try {
    await unlink(path);
  } catch (error) {
    console.error(error);
  }
}
