import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder } from 'meshoptimizer';
await MeshoptDecoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const d = await io.read(process.argv[2]); for (const m of d.getRoot().listMaterials()) console.log(m.getName(), m.getAlphaMode(), m.getAlphaCutoff(), m.getBaseColorTexture()?.getName(), m.getBaseColorTexture()?.getMimeType(), m.getDoubleSided());
