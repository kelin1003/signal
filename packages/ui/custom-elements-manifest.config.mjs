export default {
  globs: ['src/trend.ts'],
  outdir: 'dist',
  plugins: [{
    name: 'publish-public-surface',
    packageLinkPhase({ customElementsManifest }) {
      for (const module of customElementsManifest.modules) {
        // The archive contains the emitted modules, not the source tree.
        module.path = module.path.replace(/^src\//, 'dist/').replace(/\.ts$/, '.js');
        for (const entry of module.exports) entry.declaration.module = module.path;
        for (const declaration of module.declarations) {
          // Omit private implementation details and the inherited HTMLElement API.
          declaration.members = declaration.members.filter(member =>
            member.privacy !== 'private' && !['onclick', 'className'].includes(member.name));
        }
      }
    },
  }],
};
