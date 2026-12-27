/** Working name. The final name and address are still open, see Q-10 in specs/decisions.md. */
export const site = {
    name: 'Smart Home Projects',
    description: 'Things that were really built: smart home, robotics, electronics and toys.',
    /** Where the pictures are stored. Moving them means changing this line. */
    photos: 'https://cdn.projects-media.workers.dev/public',
    code: 'https://github.com/HomeSmartMesh/homesmartmesh.github.io',
    /** The website before this one. It links back here. */
    classic: 'https://homesmartmesh.github.io/classic-website/',
};

/** A link inside the site, wherever it is deployed. Paths have no slash at the start. */
export const href = (path = '') => import.meta.env.BASE_URL + path;
