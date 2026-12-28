export default {
  globs: ['src/trend.ts', 'src/topology.ts'],
  outdir: 'dist',
  plugins: [{
    name: 'publish-public-surface',
    packageLinkPhase({ customElementsManifest }) {
      for (const module of customElementsManifest.modules) {
        // The archive contains the emitted modules, not the source tree.
        module.path = module.path.replace(/^src\//, 'dist/').replace(/\.ts$/, '.js');
        // Types and internal helpers are not part of the manifest.
        module.declarations = module.declarations.filter(declaration => declaration.customElement);
        module.exports = module.declarations.flatMap(({ name, tagName }) => {
          const declaration = { name, module: module.path };
          return [
            { kind: 'js', name, declaration },
            { kind: 'custom-element-definition', name: tagName, declaration },
          ];
        });
        for (const declaration of module.declarations) {
          // The source extends a base class that also loads in Node. In a browser it is HTMLElement.
          declaration.superclass = { name: 'HTMLElement' };
          // Each public member has a description. The analyzer also finds properties of private elements.
          declaration.members = declaration.members.filter(member => member.privacy !== 'private' && member.description);
        }
      }
    },
  }],
};
