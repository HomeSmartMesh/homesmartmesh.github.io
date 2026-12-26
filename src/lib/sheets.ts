import {parse} from 'yaml';
import {z} from 'astro/zod';
import {projects} from './db';

/** Reference sheets for work at the desk: schematics, pins, wiring and commands of a project. One file per project in data/sheets. */
const link = z.strictObject({title: z.string(), url: z.url()});
const schema = z.strictObject({
    /** The drawing that is needed most, opened from the top of the page. */
    main: z.strictObject({title: z.string(), line: z.string(), url: z.url()}).optional(),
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
        /** Where the facts come from, as close as a link can get. */
        source: link,
    })).min(1),
});
export type Sheets = z.infer<typeof schema>;

const files = Object.entries(import.meta.glob<string>('/data/sheets/*.yaml', {query: '?raw', import: 'default', eager: true}));
const all = new Map(files.map(([file, text]) => {
    const id = file.split('/').at(-1)!.replace('.yaml', '');
    if (!projects.some((project) => project.id === id)) throw new Error(`${file}: there is no project "${id}".`);
    const result = schema.safeParse(parse(text));
    if (!result.success) throw new Error(`${file}\n${z.prettifyError(result.error)}`);
    for (const {title, head, rows} of result.data.sheets)
        if (rows.some((row) => row.length > head.length)) throw new Error(`${file}: a row of "${title}" has more cells than the head.`);
    return [id, result.data] as const;
}));

export const sheetsOf = (projectId: string) => all.get(projectId);
export const sheetsPath = (projectId: string) => `projects/${projectId}/schematics-and-pins/`;
export const projectsWithSheets = projects.filter(({id}) => all.has(id));
