// All the other scenarios. Only files.ts imports this.
export default import.meta.glob('../../../content/scenarios/[!a-l]*.json', {
  eager: true,
  import: 'default',
});
