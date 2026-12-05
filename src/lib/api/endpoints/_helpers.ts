/** Append `?character_guid=` when a character is selected (client- and server-safe). */
export function withCharacter(base: string, characterGuid: string | null = null): string {
  if (characterGuid === null) return base;
  const separator = base.includes('?') ? '&' : '?';
  return `${base}${separator}character_guid=${encodeURIComponent(characterGuid)}`;
}
