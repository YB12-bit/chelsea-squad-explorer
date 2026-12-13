/*
 * Starting XI shown on the 3D pitch. Edit this file to change the lineup.
 *
 *   name    - matched against displayName in data.js (accents and case ignored)
 *   num     - shirt number (the FPL feed doesn't include squad numbers)
 *   x, y    - position on the pitch in %, Chelsea attacking UP the screen
 *   hx, hy  - centre of the heatmap in %, on a pitch with Chelsea attacking LEFT TO RIGHT
 *   spread  - how widely the heatmap spreads (about 0.5 for a keeper, 1.4 for a box-to-box midfielder)
 *
 * SAMPLE DATA: `sample` (running stats per 90 minutes) and the heatmaps built from hx/hy are
 * made-up example values for the design. The FPL feed has no tracking data. Replace them with
 * real figures when you have a source (e.g. a paid provider such as Opta or SkillCorner).
 */
window.CHELSEA_LINEUP = {
  formation: '4-2-3-1',
  defaultPlayer: 'Palmer',
  players: [
    { name: 'Emegha',     num: 22, x: 50, y: 13, hx: 82, hy: 50, spread: 1.1, sample: { km: 9.8,  sprints: 25, top: 34.6 } },
    { name: 'Neto',       num: 7,  x: 20, y: 32, hx: 68, hy: 18, spread: 1.2, sample: { km: 11.0, sprints: 31, top: 35.0 } },
    { name: 'Rogers',     num: 17, x: 50, y: 32, hx: 68, hy: 50, spread: 1.3, sample: { km: 11.2, sprints: 22, top: 33.8 } },
    { name: 'Palmer',     num: 10, x: 80, y: 32, hx: 68, hy: 76, spread: 1.2, sample: { km: 10.4, sprints: 17, top: 32.4 } },
    { name: 'Lavia',      num: 45, x: 34, y: 51, hx: 46, hy: 40, spread: 1.4, sample: { km: 11.4, sprints: 14, top: 31.2 } },
    { name: 'Caicedo',    num: 25, x: 66, y: 51, hx: 46, hy: 60, spread: 1.4, sample: { km: 11.9, sprints: 18, top: 32.6 } },
    { name: 'Chavarria',  num: 29, x: 13, y: 69, hx: 38, hy: 14, spread: 1.3, sample: { km: 10.6, sprints: 24, top: 33.2 } },
    { name: 'Colwill',    num: 6,  x: 38, y: 72, hx: 26, hy: 38, spread: 0.9, sample: { km: 10.1, sprints: 12, top: 32.0 } },
    { name: 'Acheampong', num: 34, x: 62, y: 72, hx: 26, hy: 62, spread: 0.9, sample: { km: 10.3, sprints: 15, top: 33.5 } },
    { name: 'Palestra',   num: 2,  x: 87, y: 69, hx: 38, hy: 86, spread: 1.3, sample: { km: 10.9, sprints: 27, top: 34.1 } },
    { name: 'Martinez',   num: 1,  x: 50, y: 88, hx: 7,  hy: 50, spread: 0.5, sample: { km: 5.4,  sprints: 2,  top: 27.1 } }
  ]
};
