// A card with a row for each thing: an icon, its name, a few words, and what stands at the end.
import type { ComponentChildren } from 'preact';
import { useId } from 'preact/hooks';
import { Icon, type IconName } from './Icon.tsx';

export const Rows = ({ children }: { children: ComponentChildren }) => (
  <ul class="rows panel">{children}</ul>
);

export const Tile = ({ icon, isDone = false }: { icon: IconName; isDone?: boolean }) => (
  <span class={isDone ? 'tile done' : 'tile'}>
    <Icon name={isDone ? 'check' : icon} size={22} />
  </span>
);

interface RowProps {
  icon: IconName;
  title: string;
  about?: ComponentChildren;
  /** At its end; a row that leads somewhere has an arrow there. */
  end?: string;
  href?: string;
  isDone?: boolean;
}

export function Row({ icon, title, about, end, href, isDone = false }: RowProps) {
  const id = useId();
  const more = [
    ...(about === undefined ? [] : [`${id}-about`]),
    ...(end === undefined ? [] : [`${id}-end`]),
  ];
  const inside = (
    <>
      <Tile icon={icon} isDone={isDone} />
      <span class="words">
        <span class="title" id={id}>
          {title}
        </span>
        {about !== undefined && (
          <span class="about" id={`${id}-about`}>
            {about}
          </span>
        )}
      </span>
      {end !== undefined && (
        <span class="end" id={`${id}-end`}>
          {end}
        </span>
      )}
      {href !== undefined && <Icon name="next" size={20} />}
    </>
  );
  return (
    <li>
      {href === undefined ? (
        <div class="row">{inside}</div>
      ) : (
        // Its name is the title alone; the rest is read after it.
        <a
          class="row"
          href={href}
          aria-labelledby={id}
          {...(more.length === 0 ? {} : { 'aria-describedby': more.join(' ') })}
        >
          {inside}
        </a>
      )}
    </li>
  );
}
