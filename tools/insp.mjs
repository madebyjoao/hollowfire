import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder});
for (const f of process.argv.slice(2)) { const d = await io.read(f); const r = d.getRoot();
 console.log(f, 'nodes:', r.listNodes().filter(n=>n.getMesh()).map(n=>n.getName()).join(','), '| anims:', r.listAnimations().map(a=>a.getName()).join(',')); }
