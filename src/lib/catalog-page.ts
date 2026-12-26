import {blockClass, boardFilter, boardRows, chipFilter, chipRows, judge, kb, place, say, scale, steps, type Choice, type Filter, type Limit, type Verdict} from './compare';
import type {Board, Chip} from './catalog';

/** Filters and comparison of the tables of chips and boards. The rows are already in the page. */
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const page = $('catalog'), form = $<HTMLFormElement>('filters'), table = $('table');
const view = page.dataset.view as 'chips' | 'boards';
const data: {chips: Chip[]; boards: Board[]} = JSON.parse($('data').textContent!);
const filter = (view === 'chips' ? chipFilter : boardFilter(data.chips)) as Filter<any>;
const items: (Chip | Board)[] = data[view];
const rows = new Map([...table.querySelectorAll<HTMLElement>('.row')].map((row) => [row.dataset.id!, row]));
const used = ({id}: {id: string}) => 'used' in rows.get(id)!.dataset;
const wishes = filter.drops.flatMap(({groups}) => groups.flatMap((group) => group.wishes));
const boxes = [...form.querySelectorAll<HTMLInputElement>('[data-wish]')];
const drops = [...form.querySelectorAll('details')];
const presets = [...form.querySelectorAll<HTMLButtonElement>('[data-preset]')];
const all = $<HTMLInputElement>('all'), only = $<HTMLInputElement>('only'), ram = $<HTMLInputElement>('ram');
const tray = document.createElement('div');

const nothing = (): Choice['limits'] => ({ram: 0, pins: 0, asleep: 0, inch: 0});
let choice: Choice = {on: new Set(), limits: nothing()}, compared: string[] = [], showAll = false, showOnly = false;

/** The address holds the whole state, so it can be shared and the back button works. */
function readAddress() {
    const query = new URLSearchParams(location.search);
    const asked = (name: string) => (query.get(name) ?? '').split(',').filter(Boolean);
    choice = {on: new Set(filter.drops.flatMap(({id, groups}) => asked(id).filter((name) => groups.some((group) => group.wishes.some((wish) => wish.id === name))))), limits: nothing()};
    for (const {id} of filter.limits) {
        const value = Number(query.get(id));
        if ((steps[id] as number[]).includes(value)) choice.limits[id] = value;
    }
    compared = [...new Set(asked('compare'))].filter((id) => rows.has(id)).slice(0, 3);
    showOnly = query.has('only');
    showAll = query.has('all') || compared.some((id) => !used({id}));
    draw();
}
function writeAddress(replace = false) {
    const query = new URLSearchParams();
    for (const {id, groups} of filter.drops) {
        const on = groups.flatMap((group) => group.wishes).filter((wish) => choice.on.has(wish.id)).map((wish) => wish.id);
        if (on.length) query.set(id, on.join());
    }
    for (const {id} of filter.limits) if (choice.limits[id]) query.set(id, `${choice.limits[id]}`);
    if (compared.length) query.set('compare', compared.join());
    if (showAll) query.set('all', '1');
    if (showOnly) query.set('only', '1');
    const address = query.size ? `?${query.toString().replaceAll('%2C', ',')}` : location.pathname;
    history[replace ? 'replaceState' : 'pushState'](null, '', address);
}

const isPreset = ({on, limits}: (typeof filter.presets)[number]) => on.length === choice.on.size && on.every((id) => choice.on.has(id))
    && filter.limits.every(({id}) => (limits?.[id] ?? 0) === choice.limits[id]);
const names = (list: {title: string}[]) => list.map(({title}) => title).join(', ');

function draw() {
    const shown = items.filter((item) => showAll || used(item));
    const active = choice.on.size > 0 || filter.limits.some(({id}) => choice.limits[id]);
    const verdicts = new Map<string, Verdict>(items.map((item) => [item.id, judge(filter, item, choice)]));
    const inState = (state: Verdict['state']) => shown.filter(({id}) => verdicts.get(id)!.state === state);

    presets.forEach((button, i) => button.setAttribute('aria-pressed', `${active && isPreset(filter.presets[i])}`));
    filter.drops.forEach(({title, groups}, i) => {
        const chosen = groups.flatMap((group) => group.wishes).filter(({id}) => choice.on.has(id));
        drops[i].querySelector('summary span')!.textContent = !chosen.length ? title : `${title}: ${chosen.length === 1 ? chosen[0].title : `${chosen.length} chosen`}`;
        drops[i].classList.toggle('set', chosen.length > 0);
    });
    for (const box of boxes) {
        const group = filter.drops.flatMap(({groups}) => groups).find((one) => one.wishes.some(({id}) => id === box.value))!;
        // How many would be left with this choice. In an `any` group, the count is for this choice alone.
        const on = new Set(group.any ? [...choice.on].filter((id) => !group.wishes.some((wish) => wish.id === id)) : choice.on).add(box.value);
        const count = shown.filter((item) => !judge(filter, item, {...choice, on}).misses.length).length;
        box.checked = choice.on.has(box.value);
        box.nextElementSibling!.textContent = `${count}`;
        box.parentElement!.classList.toggle('zero', !count && !box.checked);
    }
    for (const {id, say} of filter.limits) {
        const value = choice.limits[id];
        if (id === 'ram') {
            ram.value = `${value ? Math.log2(value) : scale.min}`;
            ram.setAttribute('aria-valuetext', value ? say(value) : 'no minimum');
            $('ram-says').textContent = value ? `RAM: ${say(value)}` : 'RAM: drag to set a minimum';
            table.style.setProperty('--cut', `${place(value || 16)}%`);
            table.classList.toggle('cutting', !!value);
        } else {
            $<HTMLInputElement>(id).value = `${(steps[id] as number[]).indexOf(value)}`;
            $(id).setAttribute('aria-valuetext', value ? say(value) : 'any');
            $(`${id}-says`).textContent = value ? say(value) : 'any';
        }
    }

    for (const item of items) {
        const row = rows.get(item.id)!, {misses, open, state} = verdicts.get(item.id)!;
        row.dataset.state = active ? state : '';
        row.hidden = !shown.includes(item) || showOnly && active && misses.length > 0;
        row.querySelector('.why')!.textContent = !active ? '' : state === 'fit' ? 'Fits' : state === 'open' ? `Not confirmed: ${open.join(', ')}`
            : state === 'near' ? `Almost: ${misses[0]}` : misses.length > 2 ? `${misses.length} things missing` : misses.join(', ').replace(/^[a-z]/, (first) => first.toUpperCase());
        row.querySelector<HTMLInputElement>('[data-compare]')!.checked = compared.includes(item.id);
    }

    const fit = inState('fit'), near = inState('near'), open = inState('open');
    const others = !showAll && active ? items.filter((item) => !used(item) && verdicts.get(item.id)!.state === 'fit') : [];
    const count = document.createElement('b');
    count.textContent = !active ? `${shown.length} ${view === 'chips' ? 'chips' : 'controller boards'}.` : fit.length ? `${fit.length} of ${shown.length} ${fit.length === 1 ? 'fits' : 'fit'}.` : 'None of them fits everything.';
    $('answer').replaceChildren(count, !active ? (view === 'boards' ? ' Each one has a chip that runs a program.' : showAll ? ` ${shown.filter((item) => !used(item)).length} of them I have not used.` : ' All of them are on a board I used.') : [
        near.length && ` ${near.length} ${near.length === 1 ? 'misses' : 'miss'} only one thing.`,
        open.length && ` Not confirmed for ${names(open)}.`,
        others.length && ` Not used yet, but would fit: ${names(others)}.`,
        !fit.length && !near.length && !open.length && ' Remove one of the choices to see more.',
    ].filter(Boolean).join(''));
    $<HTMLButtonElement>('reset').disabled = !active;
    only.checked = showOnly;

    if (view === 'chips') {
        all.checked = showAll;
        const chips = fit.filter(used), boards = data.boards.filter((board) => chips.some(({id}) => id === board.chip)).length;
        const link = $<HTMLAnchorElement>('to-boards');
        link.hidden = !active || !boards;
        link.textContent = boards === 1 ? 'See the board with this chip' : `See the ${boards} boards with ${chips.length === 1 ? 'this chip' : 'these chips'}`;
        link.href = `${link.pathname}?chip=${chips.map(({id}) => id).join()}`;
    }
    compare();
}

const element = (tag: string, text = '', className = '') => Object.assign(document.createElement(tag), {textContent: text, className});
function compare() {
    const box = $('compare'), chosen = compared.map((id) => items.find((item) => item.id === id)!);
    tray.hidden = !chosen.length;
    if (chosen.length) {
        const text = element('span', chosen.length === 1 ? `${chosen[0].title}: tick one or two more to compare` : names(chosen));
        const go = element('a', 'Show the differences') as HTMLAnchorElement, clear = element('button', 'Clear');
        go.href = '#compare';
        go.onclick = (event) => { event.preventDefault(); box.scrollIntoView(); };
        clear.onclick = () => { compared = []; writeAddress(); draw(); };
        tray.replaceChildren(text, ...(chosen.length > 1 ? [go] : []), clear);
    }
    box.hidden = chosen.length < 2;
    if (box.hidden) return;
    const facts = (view === 'chips' ? chipRows() : boardRows(data.chips)) as [string, (item: any) => any][];
    const different = facts.filter(([, value]) => new Set(chosen.map((item) => say(value(item)))).size > 1);
    const grid = element('table'), head = element('tr'), body = element('tbody');
    head.append(element('td'), ...chosen.map(({id, title}) => {
        const cell = element('th') as HTMLTableCellElement, link = rows.get(id)!.querySelector('.who a')!.cloneNode() as HTMLAnchorElement;
        cell.scope = 'col';
        link.textContent = title;
        cell.append(link);
        return cell;
    }));
    body.append(...different.map(([name, value]) => {
        const row = element('tr'), title = element('th', name) as HTMLTableCellElement;
        title.scope = 'row';
        row.append(title, ...chosen.map((item) => {
            const cell = element('td'), block = element('p', '', `block ${blockClass(value(item))}`);
            block.append(element('b', say(value(item))));
            cell.append(block);
            return cell;
        }));
        return row;
    }));
    const top = element('thead');
    top.append(head);
    grid.append(top, body);
    const same = facts.length - different.length;
    box.replaceChildren(element('h2', 'What is different'), grid, element('p', `${same} more rows are the same for all of them and are left out.`, 'soft'));
}

/** Every change goes through here. A slider replaces its step in the history, so that dragging adds none. */
function change(replace = false) { writeAddress(replace); draw(); }
const clearAll = () => { choice = {on: new Set(), limits: nothing()}; };

form.onsubmit = (event) => event.preventDefault();
presets.forEach((button, i) => (button.onclick = () => {
    const {on, limits} = filter.presets[i], pressed = isPreset(filter.presets[i]);
    clearAll();
    if (!pressed) choice = {on: new Set(on), limits: {...nothing(), ...limits}};
    change();
}));
$('reset').onclick = () => { clearAll(); change(); presets[0].focus(); };
for (const box of boxes) box.onchange = () => { box.checked ? choice.on.add(box.value) : choice.on.delete(box.value); change(); };
for (const slider of form.querySelectorAll<HTMLInputElement>('[data-limit]')) slider.oninput = () => {
    const id = slider.id as Limit;
    choice.limits[id] = steps[id][Number(slider.value)];
    change(true);
};
only.onchange = () => { showOnly = only.checked; change(); };
if (all) all.onchange = () => { showAll = all.checked; change(); };
table.addEventListener('change', (event) => {
    const box = event.target as HTMLInputElement;
    if (!('compare' in box.dataset)) return;
    compared = box.checked ? [...compared, box.value].slice(-3) : compared.filter((id) => id !== box.value);
    change();
});
if (ram) {
    const mark = (size: number) => size ? Math.log2(size) : scale.min;
    ram.oninput = () => {
        const at = Number(ram.value);
        choice.limits.ram = steps.ram.reduce((best, size) => Math.abs(mark(size) - at) < Math.abs(mark(best) - at) ? size : best);
        change(true);
    };
    ram.onkeydown = (event) => {
        const by = {ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1}[event.key];
        if (!by) return;
        event.preventDefault();
        choice.limits.ram = steps.ram[Math.min(steps.ram.length - 1, Math.max(0, steps.ram.indexOf(choice.limits.ram) + by))];
        change(true);
    };
    ram.hidden = false;
}
// One drop-down is open at a time. A click outside or Escape closes it.
document.addEventListener('click', (event) => drops.forEach((drop) => { if (!drop.contains(event.target as Node)) drop.open = false; }));
document.addEventListener('keydown', (event) => {
    const open = event.key === 'Escape' && drops.find((drop) => drop.open);
    if (open) { open.open = false; open.querySelector('summary')!.focus(); }
});
addEventListener('popstate', readAddress);

tray.className = 'tray';
page.append(tray);
form.hidden = false;
table.querySelectorAll<HTMLElement>('[data-compare]').forEach((box) => (box.hidden = false));
readAddress();
// Coming from a "Compare" link, the comparison is what the visitor wants to see.
if (compared.length > 1 && ![...choice.on].length && !history.state && performance.getEntriesByType('navigation').every((entry) => (entry as PerformanceNavigationTiming).type === 'navigate')) $('compare').scrollIntoView();
