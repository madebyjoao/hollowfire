import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder } from 'meshoptimizer';
await MeshoptDecoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
for (const f of process.argv.slice(2)) { const d = await io.read(f); const nodes = d.getRoot().listNodes(); const hips = nodes.find(n => /^hips$/i.test(n.getName()));
 console.log(f.split('/').pop().padEnd(28), 'bones', d.getRoot().listSkins()[0]?.listJoints().length, 'hipsY', hips && hips.getTranslation()[1].toFixed(3), nodes.filter(n=>/hand|slot/i.test(n.getName())).map(n=>n.getName()).join(' ')); }
