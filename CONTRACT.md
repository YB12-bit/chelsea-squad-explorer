# Chelsea Squad Explorer: shared contract

A static website (no build step, no server needed: open `index.html` directly in a browser).
No Python or Node is installed on this machine. Use PowerShell for any data processing.

## Features
1. **Homepage**: the Chelsea squad grouped by position (Goalkeepers, Defenders, Midfielders, Forwards), one card per player.
2. **Player view**: clicking a card shows that player's full stats.
3. **Compare**: pick any two players and see their stats side by side (including a radar/bar chart).

## Files and who owns them
| File | Owner |
|---|---|
| `raw/fpl-bootstrap.json` | Source data (Fantasy Premier League bootstrap-static feed, Gameweek 15, 2026/27). Read only. |
| `build-data.ps1` | Data agent: PowerShell script that turns the raw feed into `data.js`. |
| `data.js` | Data agent: generated output. |
| `index.html`, `styles.css`, `app.js` | Design agent. |
| `sample-data.js` | Design agent: a small hand-written sample that follows this contract, for testing only. |

`index.html` must load `data.js` **before** `app.js` with plain `<script>` tags (not `fetch`, which fails on `file://`).

## The data format (`data.js`)
```js
window.CHELSEA_DATA = {
  generatedAt: "2026-12-13",          // date the script ran
  season: "2026/27",
  gameweek: 15,                       // current gameweek from the feed
  team: { name: "Chelsea", shortName: "CHE" },
  players: [
    {
      id: 123,                        // FPL element id (number)
      code: 244851,                   // FPL player code (number)
      firstName: "Cole",
      lastName: "Palmer",
      displayName: "Palmer",          // FPL web_name
      position: "MID",                // one of "GK", "DEF", "MID", "FWD"
      price: 9.5,                     // now_cost / 10, in £m
      photo: "https://resources.premierleague.com/premierleague/photos/players/250x250/p244851.png",
      status: "a",                    // a = available, d = doubtful, i = injured, s = suspended, u = unavailable, n = not in squad
      news: "",                       // injury/news text, may be ""
      stats: {                        // ALL numbers (the feed stores several of these as strings: convert them)
        totalPoints: 65, pointsPerGame: 4.3, form: 3.6,
        minutes: 1320, starts: 15,
        goals: 4, assists: 5, xG: 3.48, xA: 1.82, xGI: 5.30,
        cleanSheets: 3, goalsConceded: 27, saves: 0,
        yellowCards: 3, redCards: 1, bonus: 3,
        influence: 292.8, creativity: 416.4, threat: 340.0, ictIndex: 104.9,
        selectedByPercent: 16.7
      }
    }
  ]
};
```
- Include every Chelsea player in the feed (team id 6), including those with 0 minutes.
- Sort players by position (GK, DEF, MID, FWD), then by totalPoints descending.
- Photos are hotlinked, so the UI must fall back gracefully (for example, initials) if an image fails to load.
- Text must be UTF-8 (names such as "João Pedro").
