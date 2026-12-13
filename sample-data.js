// Hand-written sample following CONTRACT.md. For testing the UI only; figures are illustrative.
window.CHELSEA_DATA = {
  generatedAt: "2026-12-13",
  season: "2026/27",
  gameweek: 15,
  team: { name: "Chelsea", shortName: "CHE" },
  players: [
    {
      id: 1, code: 100001, firstName: "Sample", lastName: "Keeper", displayName: "Keeper",
      position: "GK", price: 5, photo: "https://example.invalid/missing-photo.png",
      status: "a", news: "",
      stats: { totalPoints: 52, pointsPerGame: 3.5, form: 4, minutes: 1350, starts: 15, goals: 0, assists: 0,
        xG: 0, xA: 0.05, xGI: 0.05, cleanSheets: 5, goalsConceded: 17, saves: 41, yellowCards: 1, redCards: 0,
        bonus: 6, influence: 310.2, creativity: 10, threat: 0, ictIndex: 32.1, selectedByPercent: 8.4 }
    },
    {
      id: 2, code: 100002, firstName: "Example", lastName: "Fullback", displayName: "Fullback",
      position: "DEF", price: 5.5, photo: "",
      status: "d", news: "Hamstring injury - 75% chance of playing",
      stats: { totalPoints: 61, pointsPerGame: 4.4, form: 5.2, minutes: 1180, starts: 14, goals: 1, assists: 3,
        xG: 0.9, xA: 2.1, xGI: 3, cleanSheets: 5, goalsConceded: 15, saves: 0, yellowCards: 4, redCards: 0,
        bonus: 7, influence: 280.4, creativity: 220.6, threat: 95, ictIndex: 59.6, selectedByPercent: 12.3 }
    },
    {
      id: 3, code: 244851, firstName: "Cole", lastName: "Palmer", displayName: "Palmer",
      position: "MID", price: 10.5, photo: "https://resources.premierleague.com/premierleague/photos/players/250x250/p244851.png",
      status: "a", news: "",
      stats: { totalPoints: 88, pointsPerGame: 6.3, form: 7.1, minutes: 1240, starts: 14, goals: 7, assists: 5,
        xG: 6.2, xA: 3.9, xGI: 10.1, cleanSheets: 4, goalsConceded: 16, saves: 0, yellowCards: 2, redCards: 0,
        bonus: 14, influence: 450.8, creativity: 520.2, threat: 610, ictIndex: 158.1, selectedByPercent: 41.7 }
    },
    {
      id: 4, code: 100004, firstName: "João", lastName: "Pedro Junqueira de Jesus", displayName: "João Pedro",
      position: "FWD", price: 7.5, photo: "https://example.invalid/also-missing.png",
      status: "i", news: "Knee injury - Expected back 03 Jan",
      stats: { totalPoints: 47, pointsPerGame: 4.7, form: 2.1, minutes: 810, starts: 9, goals: 5, assists: 1,
        xG: 4.4, xA: 0.8, xGI: 5.2, cleanSheets: 2, goalsConceded: 11, saves: 0, yellowCards: 1, redCards: 1,
        bonus: 5, influence: 190.2, creativity: 120.4, threat: 380, ictIndex: 69, selectedByPercent: 5.6 }
    },
    {
      id: 5, code: 100005, firstName: "Loan", lastName: "Prospect", displayName: "Prospect",
      position: "MID", price: 4.5, photo: "",
      status: "u", news: "Has joined another club on loan for the rest of the season",
      stats: { totalPoints: 0, pointsPerGame: 0, form: 0, minutes: 0, starts: 0, goals: 0, assists: 0,
        xG: 0, xA: 0, xGI: 0, cleanSheets: 0, goalsConceded: 0, saves: 0, yellowCards: 0, redCards: 0,
        bonus: 0, influence: 0, creativity: 0, threat: 0, ictIndex: 0, selectedByPercent: 0.1 }
    }
  ]
};
