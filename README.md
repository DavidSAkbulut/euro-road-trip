<p align="center"><img src="emblem.webp" width="220" alt="Euro Road Trip"></p>

# Euro Road Trip

A relaxed driving game in the browser: pick a classic car, turn on the radio and cruise through 14 European countries. Drive yourself or let the autopilot do it.

**[Play it in the browser](https://davidsakbulut.github.io/euro-road-trip/)** (WebGL 2; the first start loads about 140 MB)

![Cockpit of the Citroën 2CV on a road in the Lake District](screenshot.jpg)

## Features

- 30 cars to walk around in the underground garage, each with its own cockpit, gauges, wipers, mirror and working radio
- 14 countries with 50.4 km of road each: Switzerland, Austria, Germany, France, Italy, Norway, England, Belgium, the Netherlands, Hungary, Croatia, Bosnia, Greece and Türkiye. England drives on the left.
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
| C | Camera |
| P | Passenger seat |
| L, twice | Low beam, high beam |
| V | Wipers: on, auto, off |
| R / N | Radio on or off / next station |
| H | Horn |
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
| `garage.js`, `showroom.js`, `saloon.js` | Cars and garage |
| `cockpit.js`, `instruments.js`, `consoles.js`, `autoradio.js`, `wipers.js` | Cockpit |
| `handling.js`, `powertrain.js`, `crash.js`, `sound.js` | Driving, engine, collisions, sound |

Run the tests with `npm test`. They need Node.js 22.15 or newer.

## Credits

Models, textures, sounds and their licences are listed in [CREDITS.md](CREDITS.md). Car names belong to their owners; this project is not connected with any car maker.
