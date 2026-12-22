import { readFile } from "node:fs/promises";

export async function comparePhotos(
  firstPath: string | null,
  secondPath: string | null
): Promise<boolean> {
  if (firstPath === null && secondPath === null) {
    return true;
  }

  if (firstPath === null || secondPath === null) {
    return false;
  }

  const first = await readFile(firstPath);
  const second = await readFile(secondPath);

  const areEqual = first.equals(second);

  return areEqual;
}
