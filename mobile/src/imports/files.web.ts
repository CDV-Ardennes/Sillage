/** Web build: no import. Same API as `files.ts`, without loading the picker. */
import type { PickedFile } from './files';

export async function pickFiles(): Promise<PickedFile[] | null> {
  return null;
}
