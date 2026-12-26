// Checks that specs, their index, requirement IDs, changes and local links agree.
import {existsSync, readdirSync, readFileSync, statSync} from 'node:fs';
import {dirname, join, relative} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const problems = [];
const read = (path) => readFileSync(join(root, path), 'utf8');
const status = (text) => text.match(/^Status: (.+?)\s*$/m)?.[1];

const index = new Map();
for (const row of read('specs/README.md').matchAll(/^\| \[[^\]]+\]\(([^)]+)\) \| ([A-Z]{3}) \| (\w+) \|/gm)) {
    index.set(row[1], {prefix: row[2], status: row[3]});
}

const ids = new Set();
for (const file of readdirSync(join(root, 'specs')).filter((f) => f.endsWith('.md'))) {
    if (file === 'README.md' || file === 'decisions.md') continue;
    const text = read(`specs/${file}`);
    const entry = index.get(file);
    if (!entry) {
        problems.push(`specs/${file}: missing from specs/README.md`);
        continue;
    }
    if (!['Draft', 'Accepted', 'Retired'].includes(status(text))) problems.push(`specs/${file}: invalid status`);
    if (status(text) !== entry.status) problems.push(`specs/${file}: status differs from specs/README.md`);
    const found = [...text.matchAll(/^- \*\*([A-Z]{3}-\d{2})\*\*/gm)].map((m) => m[1]);
    if (!found.length) problems.push(`specs/${file}: no requirements`);
    for (const id of found) {
        if (!id.startsWith(entry.prefix)) problems.push(`specs/${file}: ${id} should start with ${entry.prefix}`);
        if (ids.has(id)) problems.push(`specs/${file}: ${id} is used twice`);
        ids.add(id);
    }
}
for (const file of index.keys()) {
    if (!existsSync(join(root, 'specs', file))) problems.push(`specs/README.md: ${file} does not exist`);
}

const changes = readdirSync(join(root, 'changes'), {withFileTypes: true}).filter((e) => e.isDirectory());
for (const {name} of changes) {
    const path = `changes/${name}/plan.md`;
    if (!/^\d{4}-\d{2}-\d{2}-[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) problems.push(`changes/${name}: invalid folder name`);
    if (!existsSync(join(root, path))) {
        problems.push(`${path}: missing`);
        continue;
    }
    const text = read(path);
    if (!['Planned', 'Active', 'Done', 'Dropped'].includes(status(text))) problems.push(`${path}: invalid status`);
    if (status(text) === 'Done' && /^- \[ \]/m.test(text)) problems.push(`${path}: Done with open tasks`);
    const covered = text.match(/^Covers: (.+)$/m)?.[1].match(/[A-Z]{3}-\d{2}/g) ?? [];
    if (!covered.length) problems.push(`${path}: covers no requirement`);
    for (const id of covered) if (!ids.has(id)) problems.push(`${path}: unknown requirement ${id}`);
}

const skip = new Set(['.git', '.cache', 'node_modules', 'dist']);
function markdown(dir) {
    return readdirSync(dir).filter((n) => !skip.has(n)).flatMap((n) => {
        const path = join(dir, n);
        if (statSync(path).isDirectory()) return markdown(path);
        return n.endsWith('.md') ? [path] : [];
    });
}
for (const file of markdown(root)) {
    for (const [, target] of readFileSync(file, 'utf8').matchAll(/\]\(([^)]+)\)/g)) {
        if (/^(https?:|#)/.test(target)) continue;
        if (!existsSync(join(dirname(file), target.split('#')[0]))) {
            problems.push(`${relative(root, file)}: broken link ${target}`);
        }
    }
}

if (problems.length) {
    console.error(problems.map((p) => `- ${p}`).join('\n'));
    process.exit(1);
}
console.log(`${index.size} specs, ${ids.size} requirements, ${changes.length} change(s): consistent.`);
