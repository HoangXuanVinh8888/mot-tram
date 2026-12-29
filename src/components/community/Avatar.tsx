/**
 * Avatars are stored as the emoji the person picked. The first set had three trains from the app's old name;
 * those keys stay in the database and in `AVATARS`, and are drawn as something that fits the new one.
 */
const SHOWN: Record<string, string> = { '🚉': '🧪', '🚂': '🔬', '🚇': '📚' }

export const avatarGlyph = (stored: string) => SHOWN[stored] ?? stored

export function Avatar({ avatar, size = 40, className = '' }: { avatar: string; size?: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full border border-line bg-raised leading-none select-none ${className}`}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.52) }}
    >
      {avatarGlyph(avatar)}
    </span>
  )
}
