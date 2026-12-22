// The course's diagram files as they are on disk, by path; the dev server picks up new ones.
export const files = import.meta.glob<string>('../../content/diagrams/*.json', {
  eager: true,
  query: '?raw',
  import: 'default',
});
