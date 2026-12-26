import {parse} from 'yaml';
import {z} from 'astro/zod';
import {boards} from './catalog';
import {parts, projects, termsOf, type Project} from './db';

/** Reference sheets for work at the desk: schematics, pins, wiring and commands of a project, or of a board that several projects can use. One file per project or part in data/sheets. */
const link = z.strictObject({title: z.string(), url: z.url()});
const stored = new Set(Object.keys(import.meta.glob('/public/schematics/*.svg', {query: '?url'})).map((path) => path.split('/').at(-1)!));
const schema = z.strictObject({
    /** Schematics, board views and wiring drawings to pan and zoom. Copies in public/schematics, since the server for repository files refuses large repositories. */
    schematics: z.array(z.strictObject({
        id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
        title: z.string(),
        text: z.array(z.string()).default([]),
        /** What the drawing shows, for those who can't see it. */
        alt: z.string(),
        file: z.string().refine((name) => stored.has(name), 'is not in public/schematics'),
        /** Width and height, in any unit. */
        size: z.array(z.number().positive()).length(2),
        source: link,
    })).default([]),
    sheets: z.array(z.strictObject({
        id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
        title: z.string(),
        text: z.array(z.string()).default([]),
        /** A component in src/drawings. */
        drawing: z.string().optional(),
        head: z.array(z.string()).min(2),
        rows: z.array(z.array(z.string()).min(2)).min(1),
        notes: z.array(z.string()).default([]),
        code: z.string().optional(),
        /** Where the facts come from, as close as a link can get, or the id of a schematic on the same page. */
        source: z.union([link, z.strictObject({title: z.string(), schematic: z.string()})]),
    })).min(1),
});
export type Sheets = z.infer<typeof schema>;

const owners = [...projects.map(({id, title, color}) => ({id, title, color, path: `projects/${id}/`})), ...parts.map(({id, title}) => ({id, title, color: undefined as string | undefined, path: `parts/${id}/`}))];
export type Owner = (typeof owners)[number];
const files = Object.entries(import.meta.glob<string>('/data/sheets/*.yaml', {query: '?raw', import: 'default', eager: true}));
const all = new Map(files.map(([file, text]) => {
    const id = file.split('/').at(-1)!.replace('.yaml', '');
    if (owners.filter((owner) => owner.id === id).length !== 1) throw new Error(`${file}: "${id}" has to be the id of one project or one part.`);
    const result = schema.safeParse(parse(text));
    if (!result.success) throw new Error(`${file}\n${z.prettifyError(result.error)}`);
    for (const {title, head, rows} of result.data.sheets)
        if (rows.some((row) => row.length > head.length)) throw new Error(`${file}: a row of "${title}" has more cells than the head.`);
    for (const {source} of result.data.sheets)
        if ('schematic' in source && !result.data.schematics.some((one) => one.id === source.schematic)) throw new Error(`${file}: there is no schematic "${source.schematic}".`);
    return [id, result.data] as const;
}));

export const sheetsOf = (id: string) => all.get(id);
/** Projects and parts with sheets, each with the path of its own page. */
export const ownersWithSheets = owners.filter(({id}) => all.has(id));
export const sheetsPath = (id: string) => `${owners.find((owner) => owner.id === id)!.path}schematics-and-pins/`;
/** Boards in a project that have their own sheets, so each pinout exists once. */
export const boardsOf = (project: Project) => termsOf(project).filter(({id, kind}) => kind === 'parts' && all.has(id));
/** Where the pins of a board are: on its own page, or on the one that its file names. */
export const pinsOf = (id: string) => all.has(id) ? id : boards.find((board) => board.id === id)?.pins;
for (const {id, pins} of boards) if (pins && !all.has(pins)) throw new Error(`data/boards/${id}.yaml: there are no pins in data/sheets/${pins}.yaml.`);
