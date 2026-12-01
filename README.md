# preschool-budget-website
The repository contains simple website for preschool budget

## Pages
- `index.html` – login (site root `/`)
- `budget/<year>/index.html` – one page per school year, served at `/budget/2025-26/`, `/budget/2026-27/`
- `birthday/index.html` – birthday guide for parents, served at `/birthday/`
- `app.html` – old address, forwards to the newest school year

Pages use root-absolute paths (`/static/...`), so the site must be served from the domain root (as on www.konwalie-finanse.pl or a local server started in the repo folder).

School years are listed in `static/scripts/years.js` (newest first); the burger menu and the login redirect use that list.

## Data layout
Each school year has its own folder: `static/data/<year>/`, e.g. `static/data/2026-27/`.
- `root_data.json` – `initialBudget`, `updatedAt` (YYYY-MM-DD) and the list of month files
- `YYYY_MM.json` – one file per month (`month`, `totalPrice`, `events`)

Only the encrypted `.enc` files are committed; the plaintext `.json` files are git-ignored.

## Birthday guide
The guide text and the gift survey answers live in `static/data/birthday/guide.json` (git-ignored). After editing, run `tools/encrypt-year.sh birthday` and commit `guide.enc`. The survey chart is computed from the `gifts.survey` answers, so adding an answer updates it.

## Adding a new school year
1. Add the year at the top of `SCHOOL_YEARS` in `static/scripts/years.js`.
2. Copy the previous `budget/<year>/index.html` to a new folder, change `data-year` and the titles.
3. Create `static/data/<year>/` with `root_data.json` and the month files.
4. Encrypt (below) and commit the `.enc` files.

## generating password command
*echo -n "{password}" | sha256sum*

## encrypting a whole school year
*tools/encrypt-year.sh 2026-27*

Checks the password against the hash in `static/scripts/login.js`, then encrypts every `.json` in `static/data/2026-27/`.

## encrypting a single file
*openssl enc -aes-256-cbc -salt -pbkdf2 -in {filename}.json -out {filename}.enc -base64*
