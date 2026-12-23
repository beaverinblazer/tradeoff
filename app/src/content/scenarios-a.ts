// The scenarios whose id begins with a letter up to l. Only files.ts imports this.
export default import.meta.glob('../../../content/scenarios/[a-l]*.json', {
  eager: true,
  import: 'default',
});
