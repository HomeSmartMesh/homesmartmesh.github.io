# Project pages

Status: Draft

A page is a story composed from building blocks, not a rendered document.

## Three levels

| Level | Page | Made from |
| --- | --- | --- |
| Lead | Own composition and one signature moment | Data, blocks and custom code |
| Standard | A chosen sequence of blocks | Data and blocks |
| Small | Generated automatically | Data and photos only |

A signature moment is one thing only this project has: placing a figurine on the whale to hear
its song, dimming the Retro Light bulbs, turning the robot in 3D.

## Building blocks

Hero, facts strip, photo story, gallery, before and after, how it works, build steps, parts list,
3D model, video, code, problem and fix, numbers, related projects.

## Requirements

- **PAG-01** The first screen has the cover, the one-line description, the status and the main links.
- **PAG-02** The page works at two depths: skimming photos and captions tells the story, and technical
  detail is there for those who open it.
- **PAG-03** Text is written in page components or short data fields, never in Markdown files.
- **PAG-04** Blocks are shared. A custom block used by a second project becomes a shared one.
- **PAG-05** Diagrams are drawn for the site, follow its colours and stay readable on a phone.
- **PAG-06** A signature moment never blocks reading. It loads on demand and has a still fallback.
- **PAG-07** Each page has its own title, description and share image, made from its data.
- **PAG-08** A project with electronics can have a page "Schematics and pins", one click from its first screen. It has no
  photos, works on a phone, and each sheet links to its source. Rovi is the first example. A bought board has this page
  with its part, so its pinout exists once, and every project with that part links to it.
- **PAG-09** Schematics, board views and wiring drawings are visible on that page. They can be moved and zoomed with
  mouse, touch and keyboard, and a click opens them in full screen, where Escape, Close and the back button lead back.
  Moving stays smooth with the largest drawing, and the lines are sharp when it rests.
- **PAG-10** A video is part of the story, with its text beside it like a photo. It shows a still picture from this site
  and plays in its place after a click. Before the click, nothing is loaded from YouTube. Its length is shown if known.
- **PAG-11** Every link that leaves the site opens in a new window and shows a small arrow. Links inside the site do
  neither. A download is a button with a download icon instead, and the page stays. The site check stops the build otherwise.
- **PAG-12** Links to GitHub carry its icon. The repositories of a project are listed with the facts below the cover, and
  again with the other links at the end of the page.
- **PAG-13** A project that can be opened and used on this site, such as a demo, has a large button to it where the page shows
  it. If the real one works only at home, the button leads to a demo with made-up values that says so, and no private address
  is published.
- **PAG-14** On the page of a system that is in use, the faults and what helped are part of the open story, with a picture, a
  drawing or something to try. Only small extras stay closed at the end.
- **PAG-15** A simulated curve is called simulated next to it, with its assumptions. Rules in it are those of the real system.
