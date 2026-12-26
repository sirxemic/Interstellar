Interstellar wormhole & blackhole simulator
==============

![interstellar](https://user-images.githubusercontent.com/831538/40886364-ba1fcdc6-6736-11e8-95f7-b67e0a1be505.jpg)

The wormhole and black hole in the movie Interstellar looked pretty awesome. Travel around and through them yourself in this little demo.

## Solar system

The Sun and the eight planets have real sizes, distances, axial tilts, rotation
periods and Keplerian orbits (JPL approximate elements, 1800-2050). The wormhole
sits next to Saturn, as in the film. Planet maps and the Milky Way are from
[Solar System Scope](https://www.solarsystemscope.com/textures/) (CC BY 4.0). The black hole is still an artistic
approximation.

The teleport menu also leads to three other galaxies, a fall into Gargantua,
an endless tesseract library (solve its three tasks to leave) and a cylinder station near
Saturn. Those places are artistic impressions, not simulations.

Keys: `0` Sun, `1`-`8` planets, `9` wormhole, `+`/`-` flight speed.

## Development

Requires Node.js 22.12 or newer and a browser with WebGL 2.

```
npm install
npm run dev      # local server with live reload
npm test
npm run lint
npm run build    # output in dist/
```

Pushing to `master` builds and deploys to GitHub Pages. Enable it once under
Settings → Pages → Source → GitHub Actions.

Originally created by [Pim Schreurs](https://github.com/sirxemic/Interstellar) (MIT license).

#### Texture credits:
- Saturn surface: http://new.math.uiuc.edu/oldnew/MA198-2008/wldavis/images/saturn_surface.jpg
- Saturn rings: http://alpha-element.deviantart.com/art/Stock-Image-Saturn-Rings-393767006
- Galaxy: http://www.geckzilla.com/apod/tycho_cyl_glow.png (processed)

#### Disclaimer
This is an unofficial, non-commercial fan project. It is not affiliated with or endorsed by the makers or rights holders of the film Interstellar.

the curvature effects you find in this project are not in any way realistic or accurate. You will not find equations based on general relativity and differential geometry here. Everything you see is "hacked" together and merely shows how black holes and wormholes _sort of_ look like from different angles.

## Walking in the station

The habitat by Saturn is a real 3D scene (`src/station`). WASD walks, dragging looks around,
Shift runs, Space jumps, G toggles flying (R/F for height), E bats the ball on the ball ground.

The habitat is a cylinder 500 m across and 2 km long with villages, canals, a hospital, a ball
ground and a shuttle hangar at the Saturn end.

The music is an original piece synthesised in the browser (`src/Music.js`). No film soundtrack is
included; "Свой трек" in the settings plays an audio file from your own computer.

Photo textures and furniture models in `public/assets/polyhaven` come from
[Poly Haven](https://polyhaven.com), licensed CC0.

## Тессеракт

Прыжок в Гаргантюа приводит в тессеракт. Чтобы выйти, нужно выполнить три задания — подсказки внизу экрана. Управление: WASD, R/F, мышь; **B** — толкнуть книгу, **M** — сигнал Морзе (коротко — точка, держать — тире).

## Перелёт и планета Пристань

На станции долетите до ангара (или **H** — шаттл) и сядьте в «Стриж» (**E**). В космосе **H** включает автопилот. На планете следуйте метке, **E** — действие.
