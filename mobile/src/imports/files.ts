/** The files that the sailor picks (ADR 0027). The picker copies them in the cache of the app: each copy is deleted. */
import { getDocumentAsync } from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';

export type PickedFile = {
  name: string;
  /** In bytes, null when the phone doesn't tell it. */
  size: number | null;
  read: () => Promise<Uint8Array>;
  /** Deletes the temporary copy. Never throws. */
  discard: () => void;
};

/** Where `expo-document-picker` puts its copies, on Android and iOS. */
const COPIES_DIRECTORY = 'DocumentPicker';

/** The app can be killed before it deletes the copies: they wait for the next import. */
function deleteOldCopies(): void {
  try {
    const directory = new Directory(Paths.cache, COPIES_DIRECTORY);
    if (directory.exists) {
      directory.delete();
    }
  } catch {
    // The phone also empties the cache by itself.
  }
}

/** Opens the picker of the phone. Null when the sailor cancels. Throws when it fails. */
export async function pickFiles(): Promise<PickedFile[] | null> {
  deleteOldCopies();
  // Every type: the phones don't know `.fit`. The content of the files is checked after.
  const result = await getDocumentAsync({ multiple: true });
  if (result.canceled) {
    return null;
  }

  return result.assets.map(({ name, size, uri }) => ({
    name,
    size: size ?? null,
    read: () => new File(uri).bytes(),
    discard: () => {
      try {
        new File(uri).delete();
      } catch {
        // `deleteOldCopies` tries again.
      }
    },
  }));
}
