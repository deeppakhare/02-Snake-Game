# Snake Game

A classic browser-based Snake game built with HTML5, CSS3, and vanilla JavaScript—featuring a dynamic DOM grid, `localStorage` high-score persistence, live score/timer HUD, input queuing, and start/game-over modals.

## Features

- **Dynamic Grid Board:** Calculates rows and columns from the board dimensions and renders cells with CSS Grid.
- **Persistent High Score:** Saves and loads the high score automatically using `localStorage`.
- **Live HUD:** Tracks **High Score**, **Score**, and **Time** (`MM:SS`).
- **Smooth Controls & Input Queue:** Supports Arrow keys and `WASD`, prevents accidental 180° self-reversals, includes `Space` / `P` pause support, and provides on-screen D-pad buttons for touch devices.
- **Difficulty & Sound:** Choose Chill, Classic, or Turbo speed, and toggle retro sound effects on or off.
- **Collision & Growth Logic:** Handles wall collisions, self-collisions, safe food spawning (avoiding occupied cells), and distinct snake-head styling.
- **Modals & Restart Flow:** Clean Start and Game Over overlays with instant replay.

## Project Structure

```text
snake-game/
├── index.html
├── style.css
├── script.js
└── README.md
```

## Getting Started

1. Clone or download the repository:
   ```bash
   git clone https://github.com/deeppakhare/02-Snake-Game.git
   cd 02-Snake-Game
   ```
2. Open `index.html` directly in your browser, or serve it with a local static server (for example, VS Code **Live Server** or Python):
   ```bash
   python3 -m http.server 8080
   ```
   Then visit `http://localhost:8080`.

## Controls

| Key | Action |
| --- | --- |
| `ArrowUp` / `W` | Move Up |
| `ArrowDown` / `S` | Move Down |
| `ArrowLeft` / `A` | Move Left |
| `ArrowRight` / `D` | Move Right |
| `Space` / `P` | Pause / Resume |
| On-screen D-pad | Move (touch devices) |

## Customization

- **Grid & Speed:** Adjust `BLOCK_SIZE` and `TICK_MS` in `script.js`.
- **Theme Colors:** Update CSS custom properties (`--bg-fill-color`, `--bg-food-color`, `--border-primary-color`, etc.) in `:root` inside `style.css`.

## License

This project is open source—feel free to add a `LICENSE` file (such as MIT) if you plan to share it publicly.