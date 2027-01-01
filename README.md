<p align="center"><img src="emblem.webp" width="220" alt="Euro Road Trip"></p>

# Euro Road Trip

A relaxed driving game in the browser: pick a classic car, turn on the radio and cruise through 14 European countries. Drive yourself or let the autopilot do it.

**[Website](https://euroroadtrip.pages.dev/)** · **[Play it in the browser](https://davidsakbulut.github.io/euro-road-trip/)** (WebGL 2; the first start loads about 40 MB, or about 20 MB on a slow connection)

![Cockpit of the Citroën 2CV on a road in the Lake District](screenshot.jpg)

## Features

- 34 cars to walk around in the underground garage, each with its own cockpit, gauges, wipers, mirror and working radio
- 14 countries with 50.4 km of road each: Switzerland, Austria, Germany, France, Italy, Norway, England, Belgium, the Netherlands, Hungary, Croatia, Bosnia, Greece and Türkiye. Everyone drives on the right, in England too.
- Five drivers to choose from at the top right of the garage. Their hands turn the wheel, and from the passenger seat you can watch them drive.
- Villages, tunnels, passes, coasts, windmills and tulip fields. The roads are inspired by real places, not copies of them.
- Clear weather, rain, fog and snow, day and night
- Traffic with collision physics, reverse gear, passenger seat
- Live radio stations, built-in music or your own files

## Run it

You need [Node.js](https://nodejs.org/) and a browser with WebGL 2. Nothing has to be installed.

```
node tools/serve.mjs
```

Open http://localhost:8325/. On slower computers, `http://localhost:8325/?scale=auto` adapts the resolution.

## Controls

| Key | Action |
| --- | --- |
| W / ↑ | Accelerate |
| S / ↓ | Brake; hold at a standstill for reverse |
| A D / ← → | Steer |
| Q / E | Turn left / right at the next junction |
| O | Autopilot |
| C | Driver, passenger or outside view |
| L, twice | Low beam, high beam |
| V | Wipers: on, auto, off |
| R / N | Radio on or off / next station |
| H | Horn, hold for longer |
| M | Driving sounds |
| F | Full screen |
| Space | Pause |

In the cockpit, drag to look around and click the radio buttons directly.

## Code

Plain JavaScript and three.js, no build step.

| File | Content |
| --- | --- |
| `world.js` | 3D scene, traffic, sky, camera, routes |
| `europe.js`, `alpine.js` | Countries and their roads |
| `houses.js`, `landmarks.js`, `woodland.js` | Villages, landmarks, forests |
| `garage.js`, `showroom.js`, `saloon.js`, `lamps.js`, `plates.js`, `horn.js` | Cars and garage |
| `quality.js` | Chooses full or light files by connection speed |
| `cockpit.js`, `instruments.js`, `clusters.js`, `gauges.js`, `cabin.js`, `mustang.js`, `consoles.js`, `autoradio.js`, `wipers.js` | Cockpit |
| `people.js` | The drivers: choice, seating and hands on the wheel |
| `handling.js`, `powertrain.js`, `crash.js`, `sound.js` | Driving, engine, collisions, sound |
| `v8.js` | The V8 of the American cars, computed cylinder by cylinder |
| `ambience.js` | Rain, snow, water and wind outside the car |

Run the tests with `npm test`. They need Node.js 22.15 or newer.

## Credits

Models, textures, sounds and their licences are listed in [CREDITS.md](CREDITS.md). Car names belong to their owners; this project is not connected with any car maker.
