// Sthamly AI web: auth client load karne se pehle ka chhota faisla. Koi bundle load nahi hota yahan.
// Browser mein pehle ka session saved hai? Ya URL mein login ka code (Google / reset link) aaya hai?
// Dono mein se kuch nahi, to naya visitor hai: auth ka bundle download hi nahi hota.

interface KeyValueReader {
  getItem(key: string): string | null;
}

export function hasStoredSessionIn(storage: KeyValueReader | null, key: string): boolean {
  if (storage === null) return false;
  try {
    return storage.getItem(key) !== null;
  } catch {
    return false;
  }
}

export function hasAuthParamsIn(search: string, hash: string): boolean {
  return /[?&]code=/.test(search) || hash.includes("access_token=");
}
