# APU GDGoC Gameshow

A Jeopardy-style quiz game that runs locally on one Windows laptop. Games are plain `.json` files in `/games` and can be edited in the app or in VS Code. Nothing is shared over the network: the server only listens on `localhost`.

## Install

Requires Node.js and npm.

```
npm install
```

After the first install the app runs fully offline (fonts and all assets are bundled).

## Run

- **Double-click `start.bat`**, or
- run `npm start` and open <http://localhost:5173>

Keep the terminal window open while playing. Close it (or press Ctrl+C) to stop.

## Running a game

1. On the setup screen pick a game, choose 2–6 teams and their names (remembered for next time), and pick a mode.
2. Click **Start game**.
3. Click a tile to open the question → teams answer out loud → press **Space** to reveal the answer → click the team that got it right → press **Esc** to go back to the board.

Host controls:

| Action | How |
| --- | --- |
| Reveal answer | **Space** or the "Reveal answer" button |
| Back to board | **Esc** or the "Back to board" button |
| Award the open tile | Click a team's name. Clicking a different team moves the points (steals); clicking the same team again takes them back |
| Manual adjustment | **−100 / +100** under each team (scores never go below 0) |
| Reopen a tile (went back to the board too early) | Click the played tile again. It reopens on both screens and keeps any points already awarded |
| Undo an accidental tile click | Right-click the played tile on the host board → **Reset tile** |
| Finish early | **End game** |

The end screen appears automatically once every tile has been played. On the end screen, **Esc** goes back to setup.

A game in progress survives an accidental refresh of either window.

## Two screens (laptop + projector)

1. Connect the projector and press **Win + P** → choose **Extend** (not Duplicate).
2. Start a game in **Two-screen** mode and click **Open audience screen**.
3. Drag the new window onto the projector and press **F11** for full screen.
4. Keep the host window on the laptop: it shows the answer before the audience sees it.

If the audience window is closed or refreshed, reopen it with the same button; it re-syncs automatically. Both windows must be in the same browser.

**Single-screen** mode shows the board, questions and host controls in one window (the answer stays hidden until you reveal it).

## Editing games

- **In the app:** on the setup screen use **New game**, **Edit**, **Duplicate**, **Rename** or **Delete**. In the editor click a tile to edit its question, answer and optional images (file picker or drag-and-drop: PNG, JPG, GIF or WEBP up to 10 MB). Press **Save** (or Ctrl+S). The editor is locked while a game is in progress.
- **In VS Code:** edit `games/<name>.json` directly. If the file has a mistake (e.g. a missing comma), the setup screen shows the error and roughly where it is; fix it and click **Refresh**.

Each save keeps the previous version as `games/<name>.json.bak`. Deleting a game also moves it to `.bak`, so you can recover it by renaming the file back to `.json`.

Uploaded images are saved in `/images`. Removing an image from a question does not delete the file.

### File format

```json
{
  "title": "GDGoC Tech Trivia",
  "categories": [
    {
      "name": "Animals",
      "tiles": [
        {
          "question": "This animal is the largest mammal on Earth.",
          "answer": "Blue whale",
          "questionImage": "images/whale.png",
          "answerImage": null
        }
      ]
    }
  ]
}
```

Each category is a column; `tiles[0]` is row 1 (100 points), `tiles[1]` row 2 (200 points), and so on. Every category must have the same number of rows. Limits: 1–7 categories, 1–7 rows.

## Configuration

Edit `config.js` and restart: `POINT_STEP` (points per row), `SCORE_STEP` (the +/− button amount), team/category/row limits, max image size, and the ports.
