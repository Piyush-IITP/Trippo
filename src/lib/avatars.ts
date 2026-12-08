export const PRESET_AVATARS = Array.from(
  { length: 12 },
  (_, idx) => `/images/avatars/avatar-${idx + 1}.png`
);

/**
 * Picks a deterministic default avatar icon from the 12 presets based on display name.
 */
export function getDefaultAvatarForName(name: string): string {
  const cleaned = name.trim() || 'Trippo';
  let hash = 0;
  for (let i = 0; i < cleaned.length; i++) {
    hash = (hash * 31 + cleaned.charCodeAt(i)) >>> 0;
  }
  return PRESET_AVATARS[hash % PRESET_AVATARS.length];
}
