import {existsSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {z} from 'astro/zod';
import {parse} from 'yaml';

/**
 * 3D models of printed things, one file per project in data/models. `npm run models` makes the files that the page
 * shows from the files to print. See docs/3d-viewer.md.
 */
const color = z.string().regex(/^#[0-9a-f]{6}$/);
const three = z.tuple([z.number(), z.number(), z.number()]);
const schema = z.array(z.strictObject({
    id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
    title: z.string(),
    text: z.string().optional(),
    /** Turns the file, in degrees around x, y and z, so that it stands as it is used. */
    turn: three.optional(),
    /** Where the first view looks from: x is right, y is up, z is to the front. */
    view: three.default([1, 0.75, 1.4]),
    parts: z.array(z.strictObject({
        /** In the repository HomeSmartMesh/models. `house.zip/house.stl` is a file inside an archive. */
        file: z.string(), name: z.string(), color, turn: three.optional(),
        /** Where the part goes when the model is taken apart, in mm. */
        apart: three.default([0, 0, 0]),
    })).min(1),
    /** Colours it was printed in. The first one is shown first. */
    colors: z.array(z.strictObject({title: z.string(), value: color})).default([]),
    download: z.strictObject({title: z.string(), url: z.url()}),
}));

const files = import.meta.glob<string>('/data/models/*.yaml', {query: '?raw', import: 'default', eager: true});

/** Width, depth and height in mm, as the script measured them. */
function sizeOf(path: string): [number, number, number] {
    const file = join(process.cwd(), 'public', path);
    if (!existsSync(file)) throw new Error(`public/${path} is missing. Run "npm run models".`);
    const bytes = readFileSync(file);
    const {asset} = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
    return asset.extras.size;
}

export function modelsOf(project: {id: string}) {
    const text = files[`/data/models/${project.id}.yaml`];
    if (!text) return [];
    const result = schema.safeParse(parse(text));
    if (!result.success) throw new Error(`data/models/${project.id}.yaml\n${z.prettifyError(result.error)}`);
    return result.data.map((model) => {
        const path = `models/${project.id}/${model.id}`;
        return {...model, glb: `${path}.glb`, poster: `${path}.webp`, size: sizeOf(`${path}.glb`)};
    });
}
export type Model = ReturnType<typeof modelsOf>[number];
