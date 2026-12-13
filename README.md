# Chelsea Squad Explorer

**Live site: https://yb12-bit.github.io/chelsea-squad-explorer/**

An interactive fan site for exploring the current Chelsea squad. The homepage shows the starting XI on a 3D pitch you can drag, spin and tilt. Click any player to see their season stats, running numbers and a heatmap. You can also browse the full squad or compare any two players side by side.

Built with plain HTML, CSS and JavaScript. There are no frameworks or build step, and no libraries: the 3D effect uses the browser's own CSS 3D transforms.

## Features

- **3D pitch:** the lineup in formation with player photos and shirt numbers.
  - It flies in on load and eases smoothly into place.
  - Drag or flick to spin it, and it keeps turning with momentum.
  - It leans towards the mouse and turns as you scroll.
  - Picking a player turns the pitch towards them and spotlights them.
- **Player profile:** season stats from the Fantasy Premier League feed (points, goals, assists, minutes, xGI, price, form), plus running stats and a heatmap.
- **Full squad:** cards grouped by position, with search, sort and position filters. Settings are kept in the URL.
- **Player pop-up:** every stat, grouped into Overview, Attacking (with per-90s), Defending, Discipline and FPL.
- **Compare:** two players side by side, with per-90 bar charts and a full stats table that marks the better value.
- **Works everywhere:** it adapts to phones, works with a keyboard, and respects the "reduce motion" system setting.

## Running it

Open `index.html` in a browser, or start the small local server included (Windows PowerShell):

```powershell
powershell -ExecutionPolicy Bypass -File serve.ps1
```

Then go to http://localhost:8080.

## Updating the data

Player stats come from the public Fantasy Premier League feed. To refresh them:

```powershell
curl.exe -L -o raw\fpl-bootstrap.json https://fantasy.premierleague.com/api/bootstrap-static/
powershell -ExecutionPolicy Bypass -File build-data.ps1
```

`build-data.ps1` turns the raw feed into `data.js`.

To change the starting XI, shirt numbers or pitch positions, edit `lineup.js`.

## A note on the data

- **Season stats are real.** They come from the Fantasy Premier League feed.
- **Running stats and heatmaps are sample data.** The free FPL feed has no tracking data, so these numbers are made up for the design, and they're labelled "Sample data" on the page. Real figures need a paid provider such as Opta or SkillCorner. They can be dropped into `lineup.js`.
- **Some photos are missing.** A few newer players have no photo in the feed yet and show their initials instead.

## Project files

| File | What it does |
|---|---|
| `index.html` | Page structure |
| `styles.css` | All styling, including the 3D pitch |
| `app.js` | Squad grid, player pop-up, compare view and URL routing |
| `pitch.js` | 3D pitch, motion and the player profile |
| `lineup.js` | Starting XI, shirt numbers and the sample running and heatmap data |
| `data.js` | Generated player data (don't edit by hand) |
| `build-data.ps1` | Rebuilds `data.js` from `raw/fpl-bootstrap.json` |
| `serve.ps1` | Tiny local web server for previewing |

## Disclaimer

This is an unofficial fan project, not affiliated with or endorsed by Chelsea FC, the Premier League or Fantasy Premier League. Player data and photos belong to their respective owners.
