import { useTheme } from '../context/ThemeContext';
import type { ThemeMode } from '../context/ThemeContext';
import { Icon } from './Icon';
import { IconButton } from './ui';

const NEXT: Record<ThemeMode, ThemeMode> = { system: 'light', light: 'dark', dark: 'system' };
const ICON = { system: 'monitor', light: 'sun', dark: 'moon' } as const;
const NAME: Record<ThemeMode, string> = { system: 'System', light: 'Light', dark: 'Dark' };

/**
 * One 44px button that cycles System → Light → Dark.
 *
 * `pinned`: pins it to the top-right corner of the nearest `relative` ancestor, out of the
 * normal flow. The position lives on an OUTER wrapper on purpose: IconButton itself is
 * `relative`, and putting `absolute` on the same element loses to it, which made the
 * toggle a grid/flex item that shifted the page layout.
 */
export function ThemeToggle({ pinned = false }: { pinned?: boolean }) {
  const { mode, setMode } = useTheme();
  const next = NEXT[mode];
  const button = (
    <IconButton label={`Theme: ${NAME[mode]}. Switch to ${NAME[next]}`} onClick={() => setMode(next)} className="shrink-0">
      <Icon name={ICON[mode]} />
    </IconButton>
  );
  return pinned ? <div className="absolute right-4 top-4 z-30 md:right-6 md:top-6">{button}</div> : button;
}
