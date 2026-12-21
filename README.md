# Tank Game!

[Play on Railway](https://ricochet-tanks-production.up.railway.app)

Select **Host game**, choose **Co-op** or **Versus**, then **Create room**. Share the invite link or the five-character room code. The host can start with 2–5 players. Everyone joins before the match begins.

## Controls

| Action | Desktop | Touch |
|---|---|---|
| Drive | WASD or arrow keys | Left stick |
| Aim and shoot | Mouse and left click, hold to repeat | Drag right stick |
| Drop mine | Space or right click | Mine button |
| Pause the game | Escape or pause button | Pause button |

One hit knocks a tank out. You can shoot down incoming shells. Your shells bounce once and can hit any player. If the barrel touches a wall or crate when you fire, the shell bursts harmlessly on contact. Each tank can have five shots and two mines in play. Mines break crates and trigger other mines. Pits block movement but allow shots over them.

The dotted line points to the crosshair, including over cover. It shows your aim before any bounce. Co-op shows teammates’ guides at reduced opacity. Versus shows only your own. Hold fire for a burst of up to six shots per second, subject to the five-shell limit. The tracks pivot on sharp turns and reverse when backing up. The turret stays aimed independently.

Solo and co-op share 20 missions. A surviving teammate brings the whole team into the next mission. Losing the whole team costs one of three shared lives and restarts the current mission. Clearing missions 5, 10 and 15 earns one extra life each. Versus is a duel for two or a free-for-all with three to five players. The last tank standing scores a point. First to five wins. Your tank is underlined on the scoreboard.

## Mission previews and enemy practice

Start solo at [mission 4](https://ricochet-tanks-production.up.railway.app/?mission=4) or [mission 8](https://ricochet-tanks-production.up.railway.app/?mission=8). These arenas adapt the supplied mid-match screenshots. The starting positions and obscured blocks are estimates. The bright outer ring of a mine blast marks its lethal radius, measured to the center of a tank.

Each link below starts a single round against one enemy. The color roles, shot caps, bounces and mine limits follow [StrategyWiki’s tank reference](https://strategywiki.org/wiki/Wii_Play/Tanks%21). Movement speeds, firing delays and AI decisions are tuned for this game.

| Opponent | Weapon | Active shots | Bounces | Mines |
|---|---|---:|---:|---:|
| [Brown](https://ricochet-tanks-production.up.railway.app/?practice=sentry) | Shell | 1 | 1 | 0 |
| [Gray](https://ricochet-tanks-production.up.railway.app/?practice=scout) | Shell | 1 | 1 | 0 |
| [Teal](https://ricochet-tanks-production.up.railway.app/?practice=rocket) | Missile | 1 | 0 | 0 |
| [Yellow](https://ricochet-tanks-production.up.railway.app/?practice=sapper) | Shell | 1 | 1 | 4 |
| [Pink](https://ricochet-tanks-production.up.railway.app/?practice=pink) | Shell | 3 | 1 | 0 |
| [Dark green](https://ricochet-tanks-production.up.railway.app/?practice=green) | Missile | 2 | 2 | 0 |
| [Purple](https://ricochet-tanks-production.up.railway.app/?practice=ace) | Shell | 5 | 1 | 2 |
| [White](https://ricochet-tanks-production.up.railway.app/?practice=white) | Shell | 5 | 1 | 2 |
| [Black](https://ricochet-tanks-production.up.railway.app/?practice=black) | Missile | 2 | 0 | 2 |

## Local development

Use Node.js 22 or newer. Run `npm ci`, then `npm start` and open [localhost](http://localhost:3000). For multiplayer testing open additional browser windows. Run `npm test` for simulation tests and `npm run build` for syntax checks.

## Deployment

The Railway project and service are both named `ricochet-tanks`. The initial deployment uses the Railway CLI from this directory. After linking the project, redeploy with `railway up --service ricochet-tanks`. The service listens on the injected `PORT` and exposes `/health` and `/play` for health checks and WebSockets. Use a single replica. Rooms are held in memory and end on redeployment. Matches continue while at least two players remain. If the host leaves, the next player becomes host. No accounts or database are needed.

See [ART.md](ART.md) for the menu artwork and generation prompt. Game graphics and audio are produced by Canvas and Web Audio.

## Music and sound credits

[**Pocket Patrol**](public/audio/patrol.mp3) is an original 64-second loop. The music note toggles the soundtrack and the speaker mutes all audio. Both preferences are saved locally. Run `node tools/score.mjs` with FFmpeg installed to synthesize the recording from the score.

The game serves five edited mono WAV files locally. The mixes combine original synthesis with [CC0](https://creativecommons.org/publicdomain/zero/1.0/) recordings.

- [Tank Tread by 77Pacer](https://freesound.org/people/77Pacer/sounds/425271/) supplies the filtered, crossfaded rattle under the motor and tread rhythm.
- [NIIIEMAND’s explosion sfx](https://niiiemand.itch.io/niiiemands-explosion-sfx) supplies explosion 09 for the cannon and 01 and 14 for tank and mine blasts.
- [Impact Sounds by Kenney](https://cc0-sounds.exi.software/collection/kenney_impactsounds/) supplies wood heavy 000, wood medium 000, plate medium 000, tin medium 000, metal medium 001 and metal light 001. The mixes use these for mine placement, ricochets, tread clicks, debris and cannon attack.
