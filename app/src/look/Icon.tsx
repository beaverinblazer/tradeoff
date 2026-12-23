// Every line icon of the app, drawn here: 24px on a 1.8 stroke.
const PATHS = {
  today: 'M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z',
  decisions: 'M12 4v16M8 20h8M5 7h14M5 7l-3 7h6zM19 7l-3 7h6z',
  progress: 'M5 20v-6M12 20V9M19 20V4',
  help: 'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1.9-1.1 1.8M12 16.8v.1',
  review: 'M4 12a8 8 0 0 1 13.7-5.6L20 9M20 4v5h-5M20 12a8 8 0 0 1-13.7 5.6L4 15M4 20v-5h5',
  book: 'M12 6c-2-1.5-4.5-2-8-2v14c3.5 0 6 .5 8 2 2-1.5 4.5-2 8-2V4c-3.5 0-6 .5-8 2zM12 6v14',
  plus: 'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 8v8M8 12h8',
  check: 'm5 12.5 4.5 4.5L19 7.5',
  back: 'M19 12H5M11 6l-6 6 6 6',
  close: 'M6 6l12 12M18 6 6 18',
  next: 'm9 5 7 7-7 7',
  chat: 'M20 5H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3v4l5-4h8a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1z',
  save: 'M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14',
  lock: 'M7 11h10a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2zM8 11V8a4 4 0 0 1 8 0v3',
  warning: 'M12 4 2.8 20h18.4zM12 10v4.5M12 17.3v.1',
  time: 'M4.5 13a7.5 7.5 0 1 0 15 0 7.5 7.5 0 1 0-15 0M12 9v4l2.5 2M9.5 3h5',
  cup: 'M5 9h12v6a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5zM17 10.5h1.5a2.5 2.5 0 0 1 0 5H17M9 3v2.5M13 3v2.5',
  idea: 'M9 18h6M10 21h4M8.5 15A6.5 6.5 0 1 1 15.5 15c-.4.4-.5.8-.5 1.5H9c0-.7-.1-1.1-.5-1.5z',
  clip: 'm20 11-8.5 8.5a5 5 0 0 1-7-7L13 4a3.4 3.4 0 0 1 4.8 4.8l-8.3 8.3a1.7 1.7 0 0 1-2.4-2.4L15 7',
  eye: 'M2.5 12C4.5 8 8 5.5 12 5.5S19.5 8 21.5 12C19.5 16 16 18.5 12 18.5S4.5 16 2.5 12zM9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  flag: 'M6 21V4M6 5h11l-2.5 4L17 13H6',
} as const;

export type IconName = keyof typeof PATHS;
export const ICONS = Object.keys(PATHS) as IconName[];

interface IconProps {
  name: IconName;
  /** In px at the usual text size; it grows with the text. */
  size?: number;
  /** For an icon that stands alone; beside a word it is hidden from a screen reader. */
  label?: string;
}

export function Icon({ name, size = 24, label }: IconProps) {
  const side = `${size / 16}rem`;
  return (
    <svg
      class="line-icon"
      viewBox="0 0 24 24"
      style={{ width: side, height: side }}
      {...(label === undefined ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label })}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
