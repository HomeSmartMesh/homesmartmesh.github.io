import {parse} from 'yaml';
import {z} from 'astro/zod';
import {photo, type Photo} from './db';

/**
 * Galleries with many examples, one file per project in data/galleries. scripts/make-gallery.mjs makes the pictures of the designs.
 * See docs/gallery.md.
 */
const schema = z.array(z.strictObject({
    id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
    title: z.string(),
    text: z.string(),
    design: z.string().optional(),
    /** A published photo of the project, by its name. */
    photo: z.string().optional(),
    back: z.string().regex(/^#[0-9a-f]{6}$/).default('#e4e6e1'),
    big: z.boolean().default(false),
}).refine(({design, photo}) => !design !== !photo, 'needs either a design or a photo'));
type Made = Record<string, {link: string | null; solid: boolean; size: [number, number]}>;

const files = import.meta.glob<string>('/data/galleries/*.yaml', {query: '?raw', import: 'default', eager: true});
const made = import.meta.glob<Made>('/data/galleries/*.made.json', {import: 'default', eager: true});

export interface Example {
    id: string; title: string; text: string; back: string; big: boolean;
    kind: 'real' | '3d' | '2d';
    photo?: Photo;
    /** Drawn by the editor: files of this site, and the address that opens the design. */
    picture?: {large: string; small: string; size: [number, number]; link: string | null};
}
export const kinds = {real: 'Real', '3d': '3D', '2d': '2D'} as const;

export function galleryOf(project: {id: string}): Example[] {
    const file = `/data/galleries/${project.id}.yaml`;
    if (!files[file]) return [];
    const result = schema.safeParse(parse(files[file]));
    if (!result.success) throw new Error(`${file}\n${z.prettifyError(result.error)}`);
    return result.data.map(({design, photo: name, ...rest}) => {
        if (name) return {...rest, kind: 'real', photo: photo(`${project.id}/${name}`)};
        const found = made[`/data/galleries/${project.id}.made.json`]?.[rest.id];
        if (!found) throw new Error(`${file}: "${rest.id}" has no picture yet. Run scripts/make-gallery.mjs.`);
        const path = `galleries/${project.id}/${rest.id}`;
        return {...rest, kind: found.solid ? '3d' : '2d', picture: {large: `${path}.webp`, small: `${path}-small.webp`, size: found.size, link: found.link && `https://websvg.github.io/voronoi/#d=${found.link}`}};
    });
}
