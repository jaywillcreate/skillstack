# Skillstack

A game site shaped like an elevator. Every floor is another game: press a button, the doors close, and they open on a new one.

| Floor | Game | Folder |
| --- | --- | --- |
| 1 | Waddle Legends | `public/games/waddle-legends` |
| 2 | Sorahana | `public/games/sorahana` |
| 3 | Zombie Kittens | `public/games/zombie-kittens` |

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

## Catalog

`public/games/catalog.json` lists the games in floor order. Worth filling in for a new game:

- `color`: `mint`, `lemon`, `violet`, `pink` or `sky`
- `controls`, `modes`: the lists on the floor's tiles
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
