# Home automation page for people who build similar things

Status: Done

Covers: PAG-02, PAG-05, PAG-06, PAG-13, PAG-14, PAG-15, PHO-03, DES-02, DES-03

The maintainer said that the page did not represent the system: it looked like a slide show, its window animation was too simple,
the faults were hidden in closed questions, and the first photo showed a phone app that is no longer used. Readers are curious
hobbyists who build similar things and want outcomes, tricks, decisions and lessons.

## Tasks

- [x] New cover, composed of an open window, a valve that is off, window contacts and the Android app
- [x] Simulation of one room twice, with and without a window contact, with a running curve
- [x] Faults and what helped in the open, with a leaking valve and a sleeping valve to try
- [x] Design decisions with a simple drawing, and a timeline with one photo for each era
- [x] Public demo of the 3D home, with a large button here and on the Home in 3D page
- [x] Ten pictures published through the photo tool
- [x] Deployed and looked at on the live site
- [x] After the review: the section about old sensor values is now one closed note without a picture, and the app section has a
  title and text that explain its two pictures

## Sources

- Faults, numbers and what helped: the pages "Real Issues" and "Android App" of the old site.
- Window rule: `py/heating/heat.py`. Rules for a warm radiator: `home-api/radiator_health.py`. Temperature rule that was
  switched off: `home-api/README.md`, all in `HomeSmartMesh/home-automation`.
- "3 out of 20 predicts 15%" is calculated here from the measured times and agrees with the measured 15%.
- The valves and window contacts are placed in 2019 because of the date of their photos, 8 September 2019.
- The simulated room is invented. Its heat store, losses and radiator are ordinary values for a room of 20 m², not measured.

## Open

- The models of the buttons and sensors in the group photo are not confirmed, so the caption names none.
- The photo of the phone in the wall frame is no longer on a page, but still public.

## Evidence

| Requirement | Result |
| --- | --- |
| PAG-05, DES-02, DES-03 | Looked at in light and dark at 1280 px and in light at 390 px, no sideways scrolling, no script errors |
| PAG-06 | Both simulations and the message line show a finished example without JavaScript |
| PAG-13 | In the demo, a click on the office lamp switched it. All its files come from this site |
| PHO-03 | No people, addresses, documents or accounts in the ten pictures. `check-site.mjs --pictures` finds every file |
