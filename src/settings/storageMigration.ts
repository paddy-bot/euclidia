// Keep existing browser data and exported libraries readable after the rebrand.
const previousBrand = "w\u0069tchcraft";
export const previousLibraryFormat = (library: string) => `${previousBrand}-${library}`;

export function migratePreviousStorage(storage: Storage) {
  const marker = "euclidia.storageMigration.v1";
  const prefix = `${previousBrand}.`;
  if (storage.getItem(marker) !== null) return;
  const previousKeys = Array.from({ length: storage.length }, (_, index) => storage.key(index))
    .filter((key): key is string => key !== null && key.startsWith(prefix));
  for (const key of previousKeys) {
    const next = `euclidia.${key.slice(prefix.length)}`;
    const value = storage.getItem(key);
    if (value !== null && storage.getItem(next) === null) storage.setItem(next, value);
  }
  storage.setItem(marker, "complete");
}
