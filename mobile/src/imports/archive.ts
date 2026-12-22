/** The ZIP archives given by « Exporter l'original » in Garmin Connect. */
import { unzipSync } from 'fflate';

import { MAX_FILE_BYTES } from '@/constants/imports';

export type ArchiveEntry = { name: string; size: number };

/** The first bytes of a ZIP file. The name of a file isn't trusted. */
const ZIP_SIGNATURE = [0x50, 0x4b, 0x03, 0x04];

export function isArchive(bytes: Uint8Array): boolean {
  return ZIP_SIGNATURE.every((byte, index) => bytes[index] === byte);
}

/** The FIT files of an archive, not extracted yet. Throws when the archive can't be read. */
export function listFitEntries(archive: Uint8Array): ArchiveEntry[] {
  const entries: ArchiveEntry[] = [];
  unzipSync(archive, {
    filter: ({ name, originalSize }) => {
      // macOS adds a hidden file next to each one.
      if (/\.fit$/i.test(name) && !name.startsWith('__MACOSX/')) {
        entries.push({ name, size: originalSize });
      }

      return false;
    },
  });

  return entries;
}

/** One file at a time, so that the app can pause between two. Throws when it can't be read. */
export function extractEntry(archive: Uint8Array, entry: ArchiveEntry): Uint8Array {
  const files = unzipSync(archive, {
    filter: ({ name, originalSize }) => name === entry.name && originalSize <= MAX_FILE_BYTES,
  });
  const bytes = files[entry.name];
  if (bytes === undefined) {
    throw new Error(`${entry.name} is not in the archive`);
  }

  return bytes;
}
