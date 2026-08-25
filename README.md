# Retrotenis

A very basic old tennis game. Two paddles, a square ball, and a dotted net — first to 11 points wins.

## Play

Open `index.html` in a browser, or from this folder run:

```bash
python3 -m http.server 8080
```

Then visit [http://localhost:8080](http://localhost:8080).

## Controls

| Action | Keys |
| --- | --- |
| Left paddle (1 player) | `W` / `S` or Arrow keys |
| Left paddle (2 players) | `W` / `S` |
| Right paddle (2 players) | Arrow Up / Arrow Down |
| Serve | `Space` (or wait a moment) |
| Back to menu | `Esc` |

In 1-player mode the right paddle is the computer. Arrow keys also move the left paddle.

## Rules

- First player to 11 points wins.
- The ball speeds up a little after each hit.
- After a point, the other side serves.
