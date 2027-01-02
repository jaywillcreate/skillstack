# Skillstack

A game site shaped like an elevator. Every floor is another game: press a button, the doors close, and they open on a new one.

| Floor | Game | Folder |
| --- | --- | --- |
| 1 | Waddle Legends | `public/games/waddle-legends` |
| 2 | Sorahana | `public/games/sorahana` |
| 3 | Zombie Kittens | `public/games/zombie-kittens` |
| 4 | The Late Shift | `public/games/late-shift` |
| 5 | Wasteland Overdrive | `public/games/wasteland-overdrive` |
| 6 | Splattershift | `public/games/splattershift` |
| 7 | Qube | `public/games/qube` |

There is nothing to install and no build step. You need Node 20 or newer.

```
npm run dev      # the site and the workshop, at http://localhost:4173
npm test         # checks updates, rollbacks and saves
```

## Update a game

**In the workshop.** Run `npm run dev`, open http://localhost:4173/workshop, pick the game, and drop in a zip, a folder or an HTML file. Then commit and push.

**In the terminal.**

```
npm run game -- list
npm run game -- add waddle-legends ~/Downloads/waddle 1.1.0 "Two new worlds"
npm run game -- add waddle-legends ~/Downloads/waddle 1.2.0 "Trial run" --hold
npm run game -- new moon-golf ~/Downloads/golf "Moon Golf" "Golf, but on the moon."
```

`--hold` adds the version without giving it to players yet.

## Go back to an older version

Press **Switch to this** in the workshop, or:

```
npm run game -- switch waddle-legends 1.0.0
```

Every version lives in its own folder and is never overwritten, so any version can come back at any time. Players can also choose an older version for themselves, under Versions on each floor.

## Put it online

1. Create an empty GitHub repository, then:
   ```
   git remote add origin https://github.com/YOU/skillstack.git
   git push -u origin main
   ```
2. In Vercel, choose **Add New, Project** and import that repository. Leave every setting as it is; `vercel.json` holds them.

Each push to `main` goes live. If the catalog is broken, `npm run check` stops the deploy and players keep the site they have.

### Use the workshop online (optional)

The workshop at `/workshop` stays off online until you add these in Vercel (Project, Settings, Environment Variables) and redeploy:

| Name | Value |
| --- | --- |
| `WORKSHOP_PASSWORD` | 16 characters or more. Anyone with it can change what players get. |
| `GITHUB_TOKEN` | A fine-grained token for this repository only, with Contents: read and write |
| `GITHUB_REPO` | `you/skillstack` |
| `GITHUB_BRANCH` | `main` |

Each change made there is one commit, and Vercel deploys it. Run `git pull` before you next work on your computer. Files over 3 MB have to go through the terminal, because Vercel limits the size of a request.

## How progress is kept

- Games save in the player's browser. All versions of a game share one save, so an update or a rollback keeps everyone's progress.
- Before a save meets a different version, a copy is kept. If a version can't read the save, the player can put the copy back at `/coat-check`. The last eight copies are kept.
- A player moves progress to another device with a ticket: a small file they download on one and hand in on the other. There are no accounts, so progress does not follow a player by itself.
- Clearing browser data clears progress. A ticket is the backup.
- Saves belong to the web address. If you change the site's domain, players need tickets to bring progress along.
- Tickets and copies cover `localStorage`. A game that saves in IndexedDB still works, but its save is not in the ticket.

If you give a game a new save format, keep reading the old one.

## What helps players

- **Reminder.** After three visits with new progress, the home page suggests taking a ticket. "Not now" hides it for 14 days.
- **Loading.** The play page shows how much of the game's first files have arrived, then opens the doors.
- **Crashes.** If a game stops, players can try again or play another version. Progress is not touched.
- **Continue.** The home page opens on the game a player used last, with a Continue button.
- **News.** After an update, returning players see the notes of every version they missed. So write notes for players.
- **Menu.** One button while playing. It pauses the game by taking its focus, so a new game should pause when its window gets a `blur` event.
- **Player card.** `/card` shows progress and stamps in every game.
- **Offline.** Games up to 15 MB are kept on the device after the first play. Bigger ones need a connection. The limit is `BIG` in `public/sw.js`.
- **Install.** The Install button appears where the browser supports it. On iPhone and iPad it shows the steps.
- **Shared links.** `/floor/<id>` shows that game's own picture and text in chats and social posts.

`npm run build` makes the floor pages and file lists. Vercel runs it on every deploy, and `npm run dev` makes them as needed, so you never have to. If you add a file to `public/js` that the home, play or coat check page uses, add it to the list at the top of `public/sw.js` too.

## Catalog

`public/games/catalog.json` lists the games in floor order. Worth filling in for a new game:

- `color`: `mint`, `lemon`, `violet`, `pink`, `sky` or `orange`
- `controls`, `touch`, `pad`, `modes`: the lists on the floor's tiles. `touch` and `pad` are the touch screen and gamepad controls.
- `warning`: what is in a game for adults, in one sentence. It adds a Mature label, and players must agree before the game loads. It does not check anyone's age.
- `turn`: set to `true` to ask phone players to turn sideways. Leave it out if the game asks by itself.
- `share`: a 1200 by 630 picture for shared links. Without it, `poster` is used.
- `save.stamps`: milestones on the player card. Each has `name`, `how`, `key`, `path`, `as` and `at`, the number that earns it.
- `logo`: the game's own logo on a clear background, for the directory and the player card. Without it, the title is written out.
- `cast`: cut-out characters that stand in front of the big letters. Without it, `poster` fills the doorway.
- `save.show`: which numbers from the save appear as progress. `as` is `number`, `count` (how many entries), `filled` (how many are not zero) or `sum`

Games run on the same web address as the site, so only publish games you trust.

## Where things are

```
public/        the site, and every version of every game
lib/           the rules for versions, and where they are stored
api/           the online workshop
scripts/       local site, terminal commands, deploy check
test/
```

Waddle Legends 1.0.0 differs from the original in one line: it loads three.js from its own folder instead of a CDN, so an old version can't stop working. Fonts are Squada One and Atkinson Hyperlegible Next, both under the SIL Open Font License.
