// Sample database shared by all mocks. Some years and statuses are placeholders.
const PROJECTS = [
  {id:'whale', title:'NFC Whale', line:'Put a figurine on the whale and the phone plays its song.', domain:'Toys', status:'Finished', year:2026, lead:1, topics:['NFC','Bluetooth','3D printing'], parts:['ESP32'], img:'whale-owl.jpg', color:'#1f6fd0', n:28},
  {id:'rovi', title:'Rovi', line:'A robot that maps a room and drives to a goal by itself.', domain:'Robotics', status:'Building', year:2025, lead:1, topics:['ROS 2','Lidar'], parts:['Raspberry Pi 5'], img:'rovi-1.jpg', color:'#0b6b45', n:18},
  {id:'retro', title:'Retro Light', line:'Eight filament bulbs on a wooden beam, each with its own brightness.', domain:'Smart home', status:'In use', year:2017, lead:1, topics:['MQTT','3D printing'], parts:['ESP32','STM32'], img:'switched-on.webp', color:'#a9530f', n:9},
  {id:'home', title:'Home Automation', line:'Open a window and the heating in that room stops.', domain:'Smart home', status:'In use', year:2018, lead:1, topics:['Zigbee','MQTT'], parts:['Raspberry Pi'], img:'home-3d.webp', color:'#4a3a8c', n:18},
  {id:'house', title:'House model', line:'A real house, printed in 3D and painted by hand.', domain:'3D printing', status:'Finished', year:2021, topics:['3D printing'], parts:[], img:'house-side.jpg', color:'#8a4b2f', n:9},
  {id:'tag', title:'Thread SensorTag', line:'A small low-power board for light, temperature, humidity and pressure.', domain:'Electronics', status:'Finished', year:2021, topics:['Thread'], parts:['nRF52840'], img:'sensortag.jpg', color:'#0f6d9f', n:12},
  {id:'led', title:'LED panel', line:'A bent panel of LEDs that paints the desk with colour.', domain:'Electronics', status:'Finished', year:2020, topics:['3D printing'], parts:['ESP32'], img:'ledpanel.jpg', color:'#7b27b5', n:3},
  {id:'uwb', title:'Indoor positioning', line:'Radio anchors that know where a tag is in the room.', domain:'Electronics', status:'Finished', year:2021, topics:['Ultra-wideband'], parts:['DWM1001'], img:'uwb.jpg', color:'#5c6670', n:9},
  {id:'remote', title:'ESP32 remote', line:'An up and down remote, after many printed attempts.', domain:'3D printing', status:'Finished', year:2021, topics:['3D printing'], parts:['ESP32'], img:'remote.jpg', color:'#3f4650', n:2},
  {id:'spools', title:'Wire spools', line:'Every colour of wire finally stays in order.', domain:'3D printing', status:'In use', year:2021, topics:['3D printing'], parts:[], img:'spools.jpg', color:'#a8323a', n:2},
  {id:'dongle', title:'Dongle programmer', line:'A printed clip that holds spring pins on a USB dongle.', domain:'3D printing', status:'Finished', year:2021, topics:['3D printing'], parts:['nRF52840'], img:'dongle.jpg', color:'#1467a8', n:12},
];
const PHOTOS = [
  ['whale-owl','whale','Result','A printed owl on the back of the whale',1280,721],
  ['whale-parts','whale','Parts','ESP32, NFC reader and the first cables',1280,721],
  ['whale-wiring','whale','Process','The first wiring between reader and ESP32',721,1280],
  ['whale-tag','whale','Process','The first tag scan',1280,720],
  ['whale-manta','whale','Process','First version: a manta with a small display',1280,721],
  ['whale-phone','whale','Process','The manta still needs a cable to the phone',1280,720],
  ['whale-box','whale','Process','Test box, manta and the first whale top',1280,721],
  ['whale-inserts','whale','Detail','Threaded inserts in the whale top',1280,721],
  ['whale-open','whale','Detail','Battery, ESP32 and reader in the belly',1280,721],
  ['whale-closed','whale','Result','The closed whale',1280,721],
  ['whale-belly','whale','Detail','Three screws and the switch from below',1280,721],
  ['whale-frog','whale','Result','A frog figurine takes its turn',560,390],
  ['rovi-1','rovi','Result','Rovi with its game controller',1280,721],
  ['rovi-2','rovi','Process','The green chassis with its two rails',1280,721],
  ['rovi-3','rovi','Process','A tower on top of the chassis',1280,721],
  ['rovi-5','rovi','Detail','Mecanum wheels up close',1280,721],
  ['rovi-6','rovi','Parts','Power bank and cables on the bench',1280,721],
  ['switched-on.webp','retro','Result','Eight bulbs under a wooden beam',1600,932],
  ['retro-placed','retro','Detail','Printed holders keep the cables in place',1280,517],
  ['house-side','house','Result','The painted house from the side',1280,960],
  ['house-front','house','Result','Balconies and garden at the front',960,1280],
  ['sensortag','tag','Result','The SensorTag in its programming adapter',1280,776],
  ['ledpanel','led','Result','The panel lights up the whole desk',1280,817],
  ['uwb','uwb','Parts','Twelve modules, just unpacked',1280,743],
  ['remote','remote','Process','Many attempts for one remote',1280,606],
  ['spools','spools','Result','Every colour of wire in its place',1280,590],
  ['dongle','dongle','Result','The clip with its spring pins',1280,606],
].map(([f,project,role,cap,w,h]) => ({src:'img/'+(f.includes('.')?f:f+'.jpg'), project, role, cap, w, h}));
const byId = id => PROJECTS.find(p => p.id === id);
const uniq = a => [...new Set(a)];
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const go = v => parent.postMessage({mock:v}, '*');
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
