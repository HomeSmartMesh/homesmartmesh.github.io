// Draws the diagrams of docs/ as SVG files. Run: node scripts/draw-diagrams.mjs
import { mkdirSync, writeFileSync } from 'node:fs';

const OUT = new URL('../docs/diagrams/', import.meta.url);
const C = { blue: ['#e3edfb', '#1f5fae'], green: ['#e2f1e4', '#2e7440'], sand: ['#fbf0d5', '#94690f'], grey: ['#eeeeec', '#666662'], red: ['#fbe6e1', '#a8412c'] };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

function diagram(name, w, h, title, build) {
  const under = [], over = [], boxes = {};
  const text = (x, y, s, { size = 15, weight = 400, fill = '#1c1c1a', anchor = 'start', halo = false } = {}) =>
    `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"${halo ? ' stroke="#fff" stroke-width="6" paint-order="stroke" stroke-linejoin="round"' : ''}>${esc(s)}</text>`;
  const d = {
    text: (...a) => over.push(text(...a)),
    // A region groups boxes that live in the same place.
    region(x, y, bw, bh, label) {
      under.push(`<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="10" fill="#fafaf8" stroke="#c9c9c4"/>`, text(x + 16, y + 28, label, { size: 17, weight: 700 }));
    },
    box(id, x, y, bw, bh, label, lines = [], color = 'grey', dashed = false) {
      boxes[id] = { x, y, w: bw, h: bh };
      const [fill, line] = C[color], top = y + bh / 2 - lines.length * 10 + 5;
      over.push(`<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="6" fill="${fill}" stroke="${line}" stroke-width="1.5"${dashed ? ' stroke-dasharray="6 4"' : ''}/>`,
        text(x + bw / 2, top, label, { size: 16, weight: 700, anchor: 'middle' }),
        ...lines.map((l, i) => text(x + bw / 2, top + 21 + i * 19, l, { size: 14, fill: '#3d3d3a', anchor: 'middle' })));
    },
    // from and to are "box.side", side is l, r, t or b. at moves the start or end along the side (0 to 1).
    arrow(from, to, label = '', { dashed = false, a = .5, b = .5, ly = -9, lx = 0, bend = .5 } = {}) {
      const pt = (ref, k) => { const [id, s] = ref.split('.'), q = boxes[id]; return { l: [q.x, q.y + q.h * k], r: [q.x + q.w, q.y + q.h * k], t: [q.x + q.w * k, q.y], b: [q.x + q.w * k, q.y + q.h] }[s]; };
      const [x1, y1] = pt(from, a), [x2, y2] = pt(to, b), side = from.split('.')[1], flat = side == 'l' || side == 'r', endFlat = /\.(l|r)$/.test(to);
      const mx = x1 + (x2 - x1) * bend, my = y1 + (y2 - y1) * bend;
      const path = flat != endFlat ? (flat ? `M${x1} ${y1}H${x2}V${y2}` : `M${x1} ${y1}V${y2}H${x2}`) : flat ? `M${x1} ${y1}H${mx}V${y2}H${x2}` : `M${x1} ${y1}V${my}H${x2}V${y2}`;
      under.push(`<path d="${path}" fill="none" stroke="#4a4a47" stroke-width="1.7" marker-end="url(#a)"${dashed ? ' stroke-dasharray="6 4"' : ''}/>`);
      if (label) over.push(text((flat ? mx : (x1 + x2) / 2) + lx, (flat ? (y1 + y2) / 2 : my) + ly, label, { size: 14, anchor: 'middle', halo: true, fill: '#3d3d3a' }));
    },
  };
  build(d);
  writeFileSync(new URL(`${name}.svg`, OUT), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(title)}" font-family="system-ui, 'Segoe UI', Helvetica, Arial, sans-serif">
<defs><marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#4a4a47"/></marker></defs>
<rect width="${w}" height="${h}" fill="#fff"/>
${under.join('\n')}
${over.join('\n')}
</svg>
`);
}

mkdirSync(OUT, { recursive: true });

diagram('where-things-live', 1000, 470, 'Originals stay private, data and pages live in GitHub, the website serves finished files', d => {
  d.region(20, 20, 270, 430, 'Yours, private');
  d.region(350, 20, 290, 430, 'GitHub repository, public');
  d.region(700, 20, 280, 430, 'Website, public');
  d.box('orig', 45, 70, 220, 80, 'Original photos', ['Google Drive, by project'], 'red');
  d.box('cad', 45, 200, 220, 80, '3D sources', ['CAD and Blender files'], 'red');
  d.box('you', 45, 335, 220, 85, 'You and an agent', ['write, check, confirm'], 'sand');
  d.box('data', 375, 70, 240, 80, 'Data in YAML', ['projects, parts, photos, models'], 'blue');
  d.box('pages', 375, 200, 240, 80, 'Pages and components', ['design and lead stories'], 'blue');
  d.box('build', 375, 335, 240, 85, 'Build', ['checks data, makes pages'], 'blue');
  d.box('files', 725, 70, 230, 80, 'Photos and videos', ['Cloudflare R2, YouTube links'], 'green');
  d.box('site', 725, 200, 230, 80, 'Pages and search index', ['static, no server'], 'green');
  d.box('visitor', 725, 335, 230, 85, 'Visitor', ['phone or desktop'], 'sand');
  d.arrow('orig.r', 'data.l', 'import');
  d.arrow('you.r', 'pages.l', 'pull request');
  d.arrow('data.b', 'pages.t'); d.arrow('pages.b', 'build.t');
  d.arrow('build.r', 'site.l', 'publish');
  d.arrow('site.b', 'visitor.t');
  d.arrow('files.b', 'site.t');
  d.arrow('data.r', 'files.l', 'upload');
  d.arrow('cad.b', 'you.t');
});

diagram('data-model', 1000, 480, 'A project points to its topics, parts, photos, 3D models and links', d => {
  d.box('project', 380, 175, 240, 130, 'Project', ['id, title, one line', 'domain, status, year', 'level, cover'], 'blue');
  d.box('topic', 40, 40, 220, 90, 'Topic', ['Zigbee, NFC, ROS 2'], 'green');
  d.box('part', 40, 195, 220, 90, 'Part', ['ESP32, Lidar, DWM1001'], 'green');
  d.box('note', 40, 350, 220, 90, 'Note', ['know-how across projects'], 'green');
  d.box('photo', 740, 40, 220, 90, 'Photo', ['role, caption, focus point'], 'sand');
  d.box('model', 740, 195, 220, 90, '3D model', ['parts, size, poster photo'], 'sand');
  d.box('link', 740, 350, 220, 90, 'Link', ['code, video, print files'], 'sand');
  d.box('story', 380, 380, 240, 70, 'Story page', ['lead projects only'], 'grey', true);
  d.arrow('project.l', 'topic.r', 'uses', { a: .25, ly: -40 }); d.arrow('project.l', 'part.r', 'built with'); d.arrow('note.r', 'project.l', 'about', { b: .75, ly: 45 });
  d.arrow('project.r', 'photo.l', 'shows', { a: .25, ly: -40 }); d.arrow('project.r', 'model.l', 'shows'); d.arrow('project.r', 'link.l', 'points to', { a: .75, ly: 45 });
  d.arrow('project.b', 'story.t', 'may have', { lx: 42, ly: 5 });
  d.text(500, 70, 'Each arrow is written once.', { anchor: 'middle', weight: 700 });
  d.text(500, 92, 'The build works out the way back, such as', { anchor: 'middle', size: 14 });
  d.text(500, 111, '"which projects use an ESP32".', { anchor: 'middle', size: 14 });
});

diagram('project-levels', 1000, 430, 'Every project enters as data, its level decides how much page it gets', d => {
  d.box('all', 30, 165, 200, 100, 'Project idea', ['old site, repositories,', 'new builds'], 'grey');
  d.box('gate', 290, 165, 200, 100, 'Ready to show?', ['really built, one line,', 'one good photo'], 'sand');
  d.box('lead', 560, 30, 180, 90, 'Lead', ['about 4 projects'], 'blue');
  d.box('std', 560, 170, 180, 90, 'Standard', ['most projects'], 'blue');
  d.box('small', 560, 310, 180, 90, 'Small', ['one idea, one print'], 'blue');
  d.box('p1', 780, 30, 195, 90, 'Own designed page', ['8 to 15 photos,', 'something to try'], 'green');
  d.box('p2', 780, 170, 195, 90, 'Page from data', ['3 to 6 photos,', 'facts and parts'], 'green');
  d.box('p3', 780, 310, 195, 90, 'Card that opens', ['1 or 2 photos'], 'green');
  d.arrow('all.r', 'gate.l');
  d.arrow('gate.r', 'lead.l', '', { a: .25 }); d.arrow('gate.r', 'std.l', 'yes'); d.arrow('gate.r', 'small.l', '', { a: .75 });
  d.arrow('lead.r', 'p1.l'); d.arrow('std.r', 'p2.l'); d.arrow('small.r', 'p3.l');
  d.box('wait', 290, 325, 200, 60, 'Stays a draft', [], 'grey', true);
  d.arrow('gate.b', 'wait.t', 'not yet', { lx: 36, ly: 5 });
});

diagram('photo-pipeline', 1000, 440, 'A photo is saved, resized, described and confirmed before it is published', d => {
  d.region(20, 20, 960, 180, 'Private, on your computer and in Google Drive');
  d.region(20, 240, 960, 180, 'Public');
  d.box('drop', 45, 75, 190, 90, '1. Pick', ['from Google Photos,', 'original goes to Drive'], 'red');
  d.box('clean', 285, 75, 190, 90, '2. Clean and resize', ['no location data,', '480, 1280, 2560 px'], 'sand');
  d.box('desc', 525, 75, 190, 90, '3. Describe', ['agent proposes caption,', 'role and focus point'], 'sand');
  d.box('ok', 765, 75, 190, 90, '4. Confirm', ['you check for faces,', 'addresses, screens'], 'sand');
  d.box('size', 765, 295, 190, 90, '5. Upload', ['sizes go to', 'Cloudflare R2'], 'blue');
  d.box('store', 525, 295, 190, 90, '6. Record', ['caption, role and', 'focus point in git'], 'blue');
  d.box('g', 285, 295, 190, 90, 'Gallery', ['by project, role, year'], 'green');
  d.box('p', 45, 295, 190, 90, 'Cards and pages', ['cropped around', 'the focus point'], 'green');
  d.arrow('drop.r', 'clean.l'); d.arrow('clean.r', 'desc.l'); d.arrow('desc.r', 'ok.l'); d.arrow('ok.b', 'size.t', 'yes', { lx: 22, ly: 5 });
  d.arrow('size.l', 'store.r'); d.arrow('store.l', 'g.r'); d.arrow('g.l', 'p.r');
});

diagram('model-pipeline', 1000, 400, 'A 3D model is exported, reduced and shown only when the visitor asks for it', d => {
  d.box('cad', 30, 50, 200, 90, 'CAD or Blender', ['one object per part'], 'red');
  d.box('glb', 290, 50, 200, 90, 'Export as GLB', ['named parts, real size'], 'blue');
  d.box('small', 550, 50, 200, 90, 'Reduce', ['goal: under 1 MB'], 'blue');
  d.box('rec', 790, 50, 180, 90, 'Model record', ['project, poster,', 'views, parts'], 'blue');
  d.box('poster', 790, 255, 180, 90, 'Poster picture', ['loads with the page'], 'green');
  d.box('tap', 550, 255, 200, 90, 'Visitor taps "3D"', ['viewer loads now'], 'sand');
  d.box('view', 290, 255, 200, 90, 'Viewer', ['turn, take apart,', 'compare with photo'], 'green');
  d.box('stl', 30, 255, 200, 90, 'Print files', ['link to download'], 'green');
  d.arrow('cad.r', 'glb.l'); d.arrow('glb.r', 'small.l'); d.arrow('small.r', 'rec.l'); d.arrow('rec.b', 'poster.t'); d.arrow('poster.l', 'tap.r'); d.arrow('tap.l', 'view.r'); d.arrow('view.l', 'stl.r');
});

diagram('visitor-paths', 1000, 470, 'Visitors enter at the explorer or directly on a project and continue through photos, parts and topics', d => {
  d.box('home', 30, 185, 200, 100, 'Explorer', ['home page, all projects,', 'filters and search'], 'blue');
  d.box('project', 400, 185, 200, 100, 'Project page', ['story, facts, parts'], 'blue');
  d.box('photo', 770, 40, 200, 90, 'Photo viewer', ['full screen, own address'], 'green');
  d.box('model', 770, 190, 200, 90, '3D viewer', ['when there is a model'], 'green');
  d.box('code', 770, 340, 200, 90, 'Code and files', ['GitHub, print files'], 'grey');
  d.box('gal', 400, 40, 200, 90, 'All photos', ['across projects'], 'blue');
  d.box('topic', 400, 340, 200, 90, 'Part or topic', ['every project using it'], 'blue');
  d.arrow('home.r', 'project.l', 'choose'); d.arrow('home.t', 'gal.l'); d.arrow('home.b', 'topic.l');
  d.arrow('gal.r', 'photo.l'); d.arrow('project.r', 'photo.l', '', { a: .25, b: .8 }); d.arrow('project.r', 'model.l'); d.arrow('project.r', 'code.l', '', { a: .75 });
  d.arrow('topic.t', 'project.b');
});
console.log('Diagrams written to docs/diagrams.');

diagram('site-and-repositories', 1000, 500, 'Project repositories hold the detail, electro-context connects them, the site gives the overview and the short way to the detail', d => {
  d.region(20, 20, 290, 460, 'Project repositories');
  d.region(355, 20, 290, 460, 'electro-context');
  d.region(690, 20, 290, 460, 'This site');
  d.box('code', 45, 70, 240, 90, 'Code and setup', ['commands, firmware,', 'build and flash steps'], 'grey');
  d.box('issues', 45, 200, 240, 90, 'Technical detail', ['protocols, measurements,', 'diagrams, few photos'], 'grey');
  d.box('map', 380, 70, 240, 90, 'Map of each project', ['which repositories, files', 'and pages belong to it'], 'sand');
  d.box('plans', 380, 200, 240, 90, 'Plans and decisions', ['across electronics,', 'firmware and printing'], 'sand');
  d.box('agent', 380, 330, 240, 90, 'Agent ends a plan', ['did state, next step', 'or wiring change?'], 'sand');
  d.box('look', 715, 70, 240, 90, 'Look', ['photos and story,', 'for everyone'], 'green');
  d.box('think', 715, 200, 240, 90, 'Think', ['state, reason, next ideas,', 'all projects at once'], 'green');
  d.box('bench', 715, 330, 240, 90, 'Work', ['schematic, pinout, wiring,', 'link to the exact file'], 'blue');
  d.arrow('map.l', 'code.r'); d.arrow('map.l', 'issues.r', '', { a: .75 });
  d.arrow('plans.b', 'agent.t');
  d.arrow('agent.r', 'think.l', 'updates', { b: .7, ly: 5 });
  d.arrow('agent.r', 'bench.l');
});
