# Loose Ends

A single-player browser detective game set in Westbridge in 1994. In **The Last Appointment**, investigate an accountant's death, challenge alibis, and build a case for means, motive, and opportunity. There's no stealth requirement, warrant paperwork, or timer.

This first release has one authored mystery with six explorable locations. Other case numbers remix the suspect, motive, weapon, and identifying clues in the same scenario. They aren't separate stories or a continuously simulated city.

## Run locally

Use a current Node.js 22 LTS release (22.13+) or newer, and npm.

```sh
npm ci
npm run dev
```

Open the local URL Vite prints. WebGL 2 gives you the full first-person view. If it's unavailable, the room index still lets you investigate the case. All game logic, art, fonts, and sounds run in the browser. No Firebase project, API keys, or database required.

## Play

Start with **New Investigation**. Read the case assignment and inspect the scene. Look for details you can cross-check at another location.

| Control | Action |
| --- | --- |
| WASD / touch arrows | Walk |
| Drag / arrow keys | Look around |
| Click, tap or E | Inspect, talk, or take a photo with the camera |
| 1 / 2 / 3 / 4 | Inspect / print kit / UV light / camera |
| I | Room index |
| M | Travel between locations |
| N | Casebook: search, timeline, people, and photographs |
| B | Evidence board: pin files, connect cards, and add notes |
| R | Draft or review your report |
| H / Esc | Field manual / back or pause |

Use **Connect** and choose two cards. Click the + on the string to label it. In interviews, ask for an alibi before presenting conflicting evidence. The report grades four conclusions and three citations. A related file in the casebook can corroborate the exhibit you cite. Revise and resubmit if you need more proof.

## Saves and sharing

There is one automatic save slot per browser profile and origin (including port). The board, report, and photos use localStorage. A new investigation replaces the previous slot after confirmation. Blocked or full storage prevents saving; clearing site data removes the save. Local saves don't transfer between localhost and a published site.

Use **Pause > Share case** to copy a link with just the case number, not your progress. A link such as `?case=73` selects that variation when the recipient starts a new investigation. Case 1 is the original. Use the same game version for matching clues.

## Publish on GitHub Pages

1. Put this project at the root of a public GitHub repository, including `.github/workflows/pages.yml` and `package-lock.json`. The workflow expects the `main` branch. Do not commit `node_modules`, `.qa`, or `dist`.
2. In the repository, open **Settings > Pages** and set **Source** to **GitHub Actions**.
3. Push to `main` or run **Actions > Deploy to GitHub Pages > Run workflow**. It installs dependencies, runs the case tests, builds, and deploys `dist`.
4. Open the URL shown by the deployment. For a project site this is normally `https://USERNAME.github.io/REPOSITORY/`. Vite uses relative asset URLs so a project subfolder works without a hard-coded repository name.

## Verification

- `npm test` checks generated evidence trails and report grading.
- `npm run build` type-checks and creates the static site in `dist`. `npm run preview` serves it locally; open it over HTTP rather than double-clicking the HTML file.
- `npm run test:browser` drives a desktop investigation and mobile smoke test in isolated profiles. It expects a running game at `http://127.0.0.1:5173/` unless `GAME_URL` is set. It looks for a local Edge, Chrome, or Chromium. Set `BROWSER_PATH` if yours is elsewhere, and `SHOTS=1` for screenshots under `.qa/`.

PowerShell example for a different port:

```powershell
$env:GAME_URL = 'http://127.0.0.1:5174/'
npm run test:browser
```
