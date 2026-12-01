import { NodeIO } from '@gltf-transform/core';
import { prune } from '@gltf-transform/functions';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read(process.argv[2]);
const keep = n => /^Track_(Collider|Surface)_/.test(n.getName());
const sizes = [];
for (const n of doc.getRoot().listNodes()) { const m = n.getMesh(); const v = m ? m.listPrimitives().reduce((a, p) => a + (p.getAttribute('POSITION')?.getCount() || 0), 0) : 0; sizes.push([n.getName(), v, JSON.stringify(n.getExtras()).slice(0, 60)]); }
console.log(sizes.filter(s => s[1] || keep({ getName: () => s[0] })).map(s => s.join(' ')).join('\n'));
for (const n of doc.getRoot().listNodes()) if (!keep(n) && n.getMesh()) n.setMesh(null);
for (const m of doc.getRoot().listMaterials()) { m.setBaseColorTexture(null); m.setNormalTexture(null); m.setOcclusionTexture(null); m.setMetallicRoughnessTexture(null); m.setEmissiveTexture(null); }
await doc.transform(prune());
await io.write(process.argv[3], doc);
