# Retrotenis

A very basic old tennis game: one person against the computer. The player is blue, the computer is red, and the first to 11 points wins.

## Play

Open `index.html` in a browser, or from this folder run:

```bash
python3 -m http.server 8080
```

Then visit [http://localhost:8080](http://localhost:8080).

## Controls

| Action | Control |
| --- | --- |
| Move blue paddle | Move the mouse or pointer vertically over the court |
| Blue player paddle | Arrow Up / Arrow Down (or `W` / `S`) |
| Serve | `Space` (or wait a moment) |
| Back to menu | `Esc` |

Mouse movement is the primary control. You can also hold the on-screen **UP** and **DOWN** buttons. The red computer paddle has a 95% chance of correctly returning each incoming shot.

The ball starts at half its original speed and only speeds up a little after each hit.

## Speeds

Choose a speed before starting:

| Level | Relative speed |
| --- | --- |
| 1 | Current speed (`1.00×`) |
| 2 | 50% faster (`1.50×`) |
| 3 | 50% faster than level 2 (`2.25×`) |
| 4 | 50% faster than level 3 (`3.375×`) |

## Rules

- First player to 11 points wins.
- The ball speeds up a little after each hit.
- After a point, the other side serves.
