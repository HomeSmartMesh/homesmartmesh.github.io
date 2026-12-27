import {parse} from 'yaml';
import {z} from 'astro/zod';
import {boards, chipOf, chips, familyOf} from './catalog';
import {kb, radiosOf} from './compare';

/**
 * The project database: YAML files in data/, checked once here. A wrong field, value or reference stops the
 * build with the name of the file.
 */
export const domains = {
    'smart-home': 'Smart home', robotics: 'Robotics', electronics: 'Electronics', toys: 'Toys', '3d-printing': '3D printing',
} as const;
/** Sleeping: not in use, but not given up. Deprecated: something else replaced it, or there is a reason against it. */
export const statuses = {
    idea: 'Idea', building: 'Being built', 'in-use': 'In use', finished: 'Finished', sleeping: 'Sleeping', deprecated: 'Deprecated',
} as const;

const keys = <T extends object>(list: T) => Object.keys(list) as [keyof T & string, ...(keyof T & string)[]];
const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);

/** Contrast of white text on a colour, as WCAG defines it. */
const onWhite = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
        .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
};

/** For those who build it: opened on demand, as text or as a table with a name in the first column. */
const details = z.array(z.strictObject({
    title: z.string(), text: z.array(z.string()).default([]), table: z.array(z.array(z.coerce.string()).min(2)).default([]),
})).default([]);
const links = z.array(z.strictObject({title: z.string(), url: z.url()})).default([]);
/** A page of this site to open and use, such as a demo, shown as a large button. */
const open = z.strictObject({title: z.string(), path: z.string().regex(/^[a-z0-9/-]+\/$/)}).optional();

const projectSchema = z.strictObject({
    id,
    title: z.string(),
    line: z.string().max(110),
    domain: z.array(z.enum(keys(domains))).min(1),
    /** Left out when no source says it. */
    status: z.enum(keys(statuses)).optional(),
    /** Why it is in this state, in one or two sentences. */
    today: z.string().optional(),
    /** Ideas and open questions for the next step. */
    next: z.array(z.string()).default([]),
    level: z.enum(['lead', 'standard', 'small']),
    /** Place in the explorer. Projects without one come last, by title. */
    order: z.number().default(1000),
    color: z.string().regex(/^#[0-9a-f]{6}$/).refine((hex) => onWhite(hex) >= 4.5, 'white text is not readable on this colour'),
    from: z.number().int().optional(),
    topics: z.array(id).default([]),
    /** Parts, controller boards and chips. A board brings its chip, so the chip is only named if no board is known. */
    parts: z.array(id).default([]),
    /** Photos are named without the project: `cover: parts` is `<project>/parts` in data/photos. */
    cover: z.string().optional(),
    /** Photos that only the page's own blocks show, so that the full-screen view has them too. */
    more: z.array(z.string()).default([]),
    open,
    intro: z.array(z.string()).default([]),
    /** The story: a heading, a few sentences and the photos or the video that show it. */
    sections: z.array(z.strictObject({
        title: z.string(), text: z.array(z.string()), photos: z.array(z.string()).default([]), open,
        /** A video on YouTube. Its still picture is public/videos/<id>.webp, with its size here. */
        video: z.strictObject({
            id: z.string().regex(/^[\w-]{11}$/), alt: z.string(), caption: z.string(), seconds: z.number().int().optional(), size: z.tuple([z.number(), z.number()]),
        }).optional(),
    }).refine(({photos, video}) => photos.length || video, 'needs a photo or a video')).default([]),
    details,
    /** What other people did with it. Each one links to its public source, and may have a small photo. */
    stories: z.strictObject({
        intro: z.string().optional(),
        list: z.array(z.strictObject({title: z.string(), text: z.string(), source: z.string(), url: z.url(), photo: z.string().optional()})).min(1),
    }).optional(),
    facts: z.array(z.strictObject({label: z.string(), value: z.string()})).default([]),
    links,
});
/** The details of a topic are its field notes: what was learned in more than one project. */
const termSchema = z.strictObject({id, title: z.string(), line: z.string(), details, links});
// Written by tools/photos, so unknown fields are its own business.
const photoSchema = z.object({
    id: z.string(),
    hash: z.string(),
    status: z.enum(['approved', 'changed', 'published']),
    alt: z.string(),
    caption: z.string(),
    role: z.string(),
    focus: z.tuple([z.number(), z.number()]),
    width: z.number(),
    height: z.number(),
    widths: z.array(z.number()).min(1),
    color: z.string(),
    preview: z.string(),
    rotate: z.number().optional(),
});

export type Project = z.infer<typeof projectSchema>;
export type Term = z.infer<typeof termSchema> & {kind: 'topics' | 'parts'; group: 'topic' | 'part' | 'chip' | 'board'};
export type Photo = z.infer<typeof photoSchema>;

function check<T>(schema: z.ZodType<T>, text: string, file: string): T {
    const result = schema.safeParse(parse(text));
    if (!result.success) throw new Error(`${file}\n${z.prettifyError(result.error)}`);
    return result.data;
}
const files = (found: Record<string, string>) => Object.entries(found);

const projectFiles = files(import.meta.glob<string>('/data/projects/*.yaml', {query: '?raw', import: 'default', eager: true}));
const photoFiles = files(import.meta.glob<string>('/data/photos/*.yaml', {query: '?raw', import: 'default', eager: true}));
const termFiles = import.meta.glob<string>('/data/{topics,parts}.yaml', {query: '?raw', import: 'default', eager: true});

const photos = new Map(photoFiles.flatMap(([file, text]) =>
    check(z.array(photoSchema), text, file).map((photo) => [photo.id, photo] as const)));

const readTerms = (kind: Term['kind'], group: Term['group']): Term[] =>
    check(z.array(termSchema), termFiles[`/data/${kind}.yaml`], `data/${kind}.yaml`).map((term) => ({...term, kind, group}));
export const topics = readTerms('topics', 'topic');
/** Everything with an address under parts/: chips, controller boards and other parts. */
export const parts: Term[] = [
    ...chips.map((chip): Term => ({
        id: chip.id, title: chip.title, kind: 'parts', group: 'chip', details: [], links: [],
        line: `${chip.cores === 1 ? 'One' : 'Two'} ${chip.core} ${chip.cores === 1 ? 'core' : 'cores'} at ${chip.mhz} MHz, ${[`${kb(chip.ram)} of RAM`, ...radiosOf(chip)].join(', ')}.`,
    })),
    ...boards.map((board): Term => {
        const chip = chipOf(board);
        return {id: board.id, title: board.title, kind: 'parts', group: 'board', details: [], links: [], line: `Board with the ${chip.title}: ${[`${kb(chip.ram)} of RAM`, ...radiosOf(chip)].join(', ')}.`};
    }),
    ...readTerms('parts', 'part'),
].sort((a, b) => a.title.localeCompare(b.title));
for (const [i, {id}] of parts.entries()) if (parts.findIndex((other) => other.id === id) !== i) throw new Error(`"${id}" is the id of two chips, boards or parts.`);
/** Parts whose page is the list of a family of chips, such as STM32. */
export const isFamily = (term: Term) => chips.some((chip) => familyOf(chip).page === term.id);

/** A photo by its id. Only what is really public can be used on a page. */
export function photo(photoId: string): Photo {
    const found = photos.get(photoId);
    if (!found) throw new Error(`There is no approved photo "${photoId}" in data/photos.`);
    if (found.status !== 'published') throw new Error(`The photo "${photoId}" is "${found.status}". Upload it with the photo tool first.`);
    return found;
}

/** All photos of a project's page in the order they appear, the cover first. */
export const photosOf = (project: Project): Photo[] =>
    [...new Set([project.cover, ...project.more, ...project.sections.flatMap(({photos}) => photos), ...(project.stories?.list ?? []).map(({photo}) => photo)].filter((name) => name !== undefined))]
        .map((name) => photo(`${project.id}/${name}`));
export const coverOf = (project: Project) => project.cover === undefined ? undefined : photo(`${project.id}/${project.cover}`);

export const projects: Project[] = projectFiles.map(([file, text]) => {
    const project = check(projectSchema, text, file);
    if (!file.endsWith(`/${project.id}.yaml`)) throw new Error(`${file}: the id "${project.id}" and the file name differ.`);
    for (const topic of project.topics) if (!topics.some((term) => term.id === topic)) throw new Error(`${file}: unknown topic "${topic}".`);
    for (const part of project.parts) if (!parts.some((term) => term.id === part)) throw new Error(`${file}: unknown part "${part}".`);
    photosOf(project); // Stops the build if one is missing or not public.
    return project;
}).sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));

/** The ids of the parts of a project, with the chips of its boards and the families of those chips. */
const allParts = (project: Project) => new Set(project.parts.flatMap((id) => {
    const board = boards.find((one) => one.id === id);
    const chip = board ? chipOf(board) : chips.find((one) => one.id === id);
    return [id, chip?.id, chip && familyOf(chip).page];
}));
export const termsOf = (project: Project): Term[] => [
    ...parts.filter((term) => allParts(project).has(term.id)),
    ...topics.filter((term) => project.topics.includes(term.id)),
];
export const projectsWith = (term: Term) => projects.filter((project) => termsOf(project).some(({id, kind}) => id === term.id && kind === term.kind));
/** What a project names itself, for its facts. */
export const namedBy = (project: Project) => termsOf(project).filter(({id, kind}) => project[kind].includes(id));
/** Parts and topics that at least one project uses, and topics with field notes. */
export const usedTerms = [...parts, ...topics].filter((term) => projectsWith(term).length || term.details.length);

/** Projects with something in common. A rare part counts more than a common topic, and neighbours on the start page win a tie. */
export function related(project: Project, count = 3) {
    const own = termsOf(project);
    const uses = (term: (typeof own)[number]) => projects.filter((other) => termsOf(other).some(({id, kind}) => id === term.id && kind === term.kind)).length;
    const weight = new Map(own.map((term) => [`${term.kind}/${term.id}`, 1 / uses(term)]));
    const score = (shared: typeof own) => shared.reduce((sum, {id, kind}) => sum + weight.get(`${kind}/${id}`)!, 0);
    const far = (other: Project) => Math.abs(other.order - project.order);
    return projects
        .filter((other) => other.id !== project.id)
        .map((other) => ({project: other, shared: termsOf(other).filter((term) => own.some((mine) => mine.id === term.id && mine.kind === term.kind))}))
        .filter(({shared}) => shared.length)
        .sort((a, b) => score(b.shared) - score(a.shared) || far(a.project) - far(b.project))
        .slice(0, count);
}

/** What is known about its state, or nothing. */
export function statusOf({status, from}: Project): string | undefined {
    if (!status) return from ? `Started in ${from}` : undefined;
    if (!from) return statuses[status];
    if (status === 'in-use') return `In use since ${from}`;
    return status === 'finished' ? `Finished, ${from}` : `${statuses[status]}, started in ${from}`;
}
export const domainsOf = ({domain}: Project) => domain.map((id) => domains[id]).join(', ');
