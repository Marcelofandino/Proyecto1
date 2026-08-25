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
| Left paddle | Arrow keys (or `W` / `S`) |
| Right paddle (2 players) | `I` / `K` |
| Serve | `Space` (or wait a moment) |
| Back to menu | `Esc` |

In 1-player mode the right paddle is the computer. Arrow keys always move the **left** paddle.

The ball starts at half its original speed and only speeds up a little after each hit.

## Rules

- First player to 11 points wins.
- The ball speeds up a little after each hit.
- After a point, the other side serves.
