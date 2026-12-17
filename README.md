# FlightBull

FlightBull is a dart scoring app for casual games with friends. It replaces the paper board: enter each throw, and the app counts the score, checks the checkout, and saves the game. You get stats, a heatmap, player records, a live lobby for a TV, and pro bots to play against. No account and no internet needed. Built as a web app and an Android app in one repo.

<img src="assets/brand/flightbull-logo-dark-bg.svg" alt="FlightBull" width="220">

## Landing page

The static landing page for FlightBull 3.0 is in the repository root:

- `index.html`, `styles.css`, `app.js`
- `assets/brand/`: the five official SVG logos, unaltered, including their c2pa metadata
- `assets/fonts/`: local Barlow Condensed files
- `assets/screenshots/`: the seven store screenshots

No framework, no build step, no external resources. To preview locally, serve the repository root:

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080` (or open `index.html` directly). To host the page, upload the repository root as a static site.

## Status (Version 3.0, December 2026)

FlightBull is not in the Play Store yet. FlightBull Pro is planned as a one-time unlock for the remaining coach lessons. Version 3.0 has no real payment flow, Pro can be enabled locally as a free test flag, and there is no price yet. Pro bots are approximations based on public statistics and are not affiliated with the named players.
