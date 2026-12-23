// The course without its scenarios. Only files.ts imports this, once the shell is drawn.
export default {
  ...import.meta.glob('../../../content/course.json', { eager: true, import: 'default' }),
  ...import.meta.glob(['../../../content/*/*.json', '!../../../content/scenarios/*'], {
    eager: true,
    import: 'default',
  }),
};
