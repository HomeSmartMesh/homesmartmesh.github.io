/**
 * Stands in for the server of the home, so that the unchanged 3D app runs on a public page. It answers the two
 * addresses the app uses, `events` and `lighting/commands`, from a made-up state. Nothing leaves the browser.
 */
(() => {
    const now = (value) => ({value, fresh: true});
    const rooms = {
        livingroom: ['LivingTop1', 'LivingTop2', 'LivingTop3', 'LivingTop4', 'LivingTop5', 'malms 1', 'malms 2', 'malms 3', 'malms 4'],
        bedroom: ['Bed Malm', 'Bed N', 'Bed W'],
        hallway: ['Entrance White 1', 'Entrance White 2', 'corridor'],
        bathroom: ['Bathroom main', 'Toilet'],
        kitchen: ['Kitchen'],
        office: ['Office main'],
    };
    const lit = new Set(['malms 1', 'malms 2', 'malms 3', 'malms 4', 'Kitchen', 'Bed N']);
    const climate = {balcony: 5, livingroom: 20.5, bedroom: 19, office: 22.5, kitchen: 21.5, bathroom: 22, hallway: 20};
    const heating = {livingroom: 45, bedroom: 10, office: 70, kitchen: 0, bathroom: 30};
    const group = (id, lightIds) => ({id, lightIds});
    const state = {
        lightingRooms: Object.entries(rooms).map(([id, names]) => ({
            id,
            lights: names.map((name) => ({id: name, name, available: true, on: now(lit.has(name)), brightness: now(80)})),
            groups: id === 'livingroom' ? [group('sofa', names.slice(0, 5)), group('malms', names.slice(5))]
                : id === 'hallway' ? [group('hallway', names.slice(0, 2))] : [],
        })),
        heatingRooms: Object.entries(heating).map(([id, demand]) => ({id, valveDemandPct: now(demand)})),
        roomClimate: Object.entries(climate).map(([id, temperature]) => ({id, temperatureC: now(temperature)})),
    };
    let stream;
    const tell = () => stream?.onmessage?.({data: JSON.stringify(state)});

    window.EventSource = class {
        constructor() {
            stream = this;
            setTimeout(tell);
        }
        close() {}
    };
    const load = window.fetch.bind(window);
    window.fetch = async (address, options) => {
        if (!String(address).startsWith('demo-api/')) return load(address, options);
        const {scope, id, field, value} = JSON.parse(options.body);
        const all = state.lightingRooms.flatMap(({lights}) => lights);
        const ids = scope === 'room' ? state.lightingRooms.find((room) => room.id === id).lights.map((light) => light.id)
            : scope === 'group' ? state.lightingRooms.flatMap(({groups}) => groups).find((one) => one.id === id).lightIds : [id];
        for (const light of all.filter((one) => ids.includes(one.id))) {
            light[field] = now(value);
            if (field === 'brightness') light.on = now(true);
        }
        setTimeout(tell, 60);
        return new Response('{"results":[]}', {headers: {'Content-Type': 'application/json'}});
    };
})();
