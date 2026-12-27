// Settings of the demo. The app in the home has its own file, with the address of its server.
const here = (path) => new URL(path, import.meta.url).href;
export default {
    scene: {background: '0x4f6f8f'},
    glTF_model: here('3d_models/home.gltf'),
    mouse: {click_hold_delay_ms: 600},
    control: {
        file: here('3d_models/configurator.gltf'), name: 'slider', space_range: 3, screen_move_sensitivity: 150,
        is_bullet_centered_not_slider: true, sliderPos_CamToObj_ratio: 0.3, sliderScale_ToObj_ratio: 2,
    },
    stats: {enabled_by_default: false},
    home_api: {
        enabled: true,
        base: 'demo-api',
        hide: ['Hue', 'MQTT'],
        heating: {
            'lzig/kitchen heat': 'kitchen', 'lzig/living heat': 'livingroom', 'lzig/bathroom heat': 'bathroom',
            'lzig/bedroom heat': 'bedroom', 'lzig/office heat': 'office',
        },
        floors: {
            Balcony_floor: 'balcony', Bathroom_floor: 'bathroom', Bedroom_floor: 'bedroom', Hallway_floor: 'hallway',
            Kitchen_floor: 'kitchen', Livingroom_floor: 'livingroom', Office_floor: 'office',
        },
    },
    hue: {enabled: false, test_hsl: false},
    mqtt: {enabled: false},
    effects: {
        lights_toon_material: false,
        outline: {enabled: true, show_gui: false, visibleEdgeColor: '#004107', hiddenEdgeColor: '#39160b'},
    },
};
