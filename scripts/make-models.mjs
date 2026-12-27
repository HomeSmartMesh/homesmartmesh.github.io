// Makes the 3D files of the site from the files to print: `npm run models`, or `npm run models -- voronoi` for one project.
// Reads data/models/<project>.yaml and writes public/models/<project>/<id>.glb. The pictures come from make-posters.mjs.
import {mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Document, Logger, NodeIO} from '@gltf-transform/core';
import {EXTMeshoptCompression, KHRMeshQuantization} from '@gltf-transform/extensions';
import {meshopt} from '@gltf-transform/functions';
import {MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier} from 'meshoptimizer';
import {unzipSync} from 'three/examples/jsm/libs/fflate.module.js';
import {parse} from 'yaml';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = 'https://raw.githubusercontent.com/HomeSmartMesh/models/main/';
/** How far the surface may move when triangles are left out, in mm. A printer is less precise. */
const tolerance = 0.05;
/** Two faces that meet at a smaller angle than this look like one round surface. */
const crease = Math.cos((32 * Math.PI) / 180);

/** A file of the models repository. `house.zip/roof.stl` is a file inside an archive. */
async function read(path) {
    const [file, inside] = path.split(/(?<=\.zip)\//);
    const cached = join(root, '.cache/models', file);
    if (!existsSync(cached)) {
        const answer = await fetch(source + encodeURI(file));
        if (!answer.ok) throw new Error(`${file}: ${answer.status}`);
        mkdirSync(dirname(cached), {recursive: true});
        writeFileSync(cached, Buffer.from(await answer.arrayBuffer()));
    }
    const bytes = new Uint8Array(readFileSync(cached));
    if (!inside) return bytes;
    const found = unzipSync(bytes)[inside];
    if (!found) throw new Error(`${file} has no ${inside}`);
    return found;
}

/** The corners of a binary STL file, turned so that y points up, with each corner stored once. */
function weld(bytes, name, [ax, ay, az]) {
    const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const count = data.getUint32(80, true);
    if (bytes.byteLength !== 84 + count * 50) throw new Error(`${name} is not a binary STL file`);
    const rad = Math.PI / 180, turn = (a, b, angle) => [a * Math.cos(angle) - b * Math.sin(angle), a * Math.sin(angle) + b * Math.cos(angle)];
    const known = new Map(), points = [], index = new Uint32Array(count * 3);
    for (let i = 0; i < count * 3; i++) {
        const at = 84 + Math.floor(i / 3) * 50 + 12 + (i % 3) * 12;
        let [x, y, z] = [0, 4, 8].map((step) => data.getFloat32(at + step, true));
        [y, z] = turn(y, z, ax * rad);
        [z, x] = turn(z, x, ay * rad);
        [x, y] = turn(x, y, az * rad);
        const key = `${Math.round(x * 1e4)},${Math.round(y * 1e4)},${Math.round(z * 1e4)}`;
        if (!known.has(key)) {
            known.set(key, points.length / 3);
            points.push(x, y, z);
        }
        index[i] = known.get(key);
    }
    return {points: new Float32Array(points), index};
}

/** One normal per corner and smooth surface: a corner on an edge is stored once for each side. */
function shade({points, index}) {
    const faces = index.length / 3, normals = new Float32Array(index.length), around = new Map();
    for (let f = 0; f < faces; f++) {
        const [a, b, c] = [0, 1, 2].map((k) => index[f * 3 + k] * 3);
        const u = [0, 1, 2].map((k) => points[b + k] - points[a + k]), v = [0, 1, 2].map((k) => points[c + k] - points[a + k]);
        // Its length is twice the area, so large faces count more.
        normals.set([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], f * 3);
        for (const p of [a, b, c]) around.set(p, [...(around.get(p) ?? []), f]);
    }
    const length = (f) => Math.hypot(normals[f * 3], normals[f * 3 + 1], normals[f * 3 + 2]) || 1;
    const known = new Map(), position = [], normal = [], out = new Uint32Array(index.length);
    for (let i = 0; i < index.length; i++) {
        const f = Math.floor(i / 3), p = index[i] * 3, sum = [0, 0, 0];
        for (const g of around.get(p)) {
            const dot = [0, 1, 2].reduce((s, k) => s + normals[f * 3 + k] * normals[g * 3 + k], 0) / (length(f) * length(g));
            if (g === f || dot > crease) for (const k of [0, 1, 2]) sum[k] += normals[g * 3 + k];
        }
        const size = Math.hypot(...sum) || 1, n = sum.map((value) => value / size);
        const key = `${p},${n.map((value) => Math.round(value * 100)).join()}`;
        if (!known.has(key)) {
            known.set(key, position.length / 3);
            position.push(points[p], points[p + 1], points[p + 2]);
            normal.push(...n);
        }
        out[i] = known.get(key);
    }
    return {position: new Float32Array(position), normal: new Float32Array(normal), index: out};
}

await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
    .registerDependencies({'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder});

const only = process.argv.slice(2);
for (const file of readdirSync(join(root, 'data/models'))) {
    const project = file.replace('.yaml', '');
    if (only.length && !only.includes(project)) continue;
    for (const model of parse(readFileSync(join(root, 'data/models', file), 'utf8'))) {
        const doc = new Document().setLogger(new Logger(Logger.Verbosity.WARN)), buffer = doc.createBuffer(), scene = doc.createScene();
        const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
        let before = 0, after = 0;
        for (const part of model.parts) {
            const mesh = weld(await read(part.file), part.file, part.turn ?? model.turn ?? [0, 0, 0]);
            before += mesh.index.length / 3;
            [mesh.index] = MeshoptSimplifier.simplify(mesh.index, mesh.points, 3, 0, tolerance, ['ErrorAbsolute']);
            after += mesh.index.length / 3;
            for (let i = 0; i < mesh.points.length; i++) {
                low[i % 3] = Math.min(low[i % 3], mesh.points[i]);
                high[i % 3] = Math.max(high[i % 3], mesh.points[i]);
            }
            const {position, normal, index} = shade(mesh);
            const accessor = (type, array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
            const primitive = doc.createPrimitive().setIndices(accessor('SCALAR', index))
                .setAttribute('POSITION', accessor('VEC3', position)).setAttribute('NORMAL', accessor('VEC3', normal));
            scene.addChild(doc.createNode(part.name).setMesh(doc.createMesh(part.name).addPrimitive(primitive)));
        }
        // Width, depth and height as printed, in mm. The page reads them from here.
        const [x, y, z] = [0, 1, 2].map((k) => Math.round(high[k] - low[k]));
        doc.getRoot().getAsset().extras = {size: [x, z, y]};
        await doc.transform(meshopt({encoder: MeshoptEncoder, level: 'high', quantizePosition: 14, quantizationVolume: 'scene'}));
        const path = join(root, 'public/models', project, `${model.id}.glb`);
        mkdirSync(dirname(path), {recursive: true});
        const bytes = await io.writeBinary(doc);
        writeFileSync(path, bytes);
        console.log(`${project}/${model.id}: ${before} to ${after} triangles, ${Math.round(bytes.length / 1024)} KB, ${x} × ${z} × ${y} mm`);
    }
}
