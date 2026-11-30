![SteamChecker](store-assets/promo/promo-1400x560.png)

# SteamChecker

I kept buying Humble Bundles where I already owned most of the games on Steam.
There's no easy way to tell from the bundle page, so I made this. It grays out
every game you already own on Steam and highlights the ones on your wishlist in
gold, so you can see at a glance whether a bundle is worth it.

**Get it:**
[Chrome Web Store](https://chromewebstore.google.com/detail/steamchecker/eopegaefgepfdedhecfbclehhffiebpk)
(also works in Brave, Vivaldi and other Chromium browsers) ·
[Firefox Add-ons](https://addons.mozilla.org/firefox/addon/steamchecker/) ·
[Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/steamchecker/efmdedldlfclapfibmnjokdfkofjknmc)

## What it looks like

Owned games are grayed out with an "Owned" tag. Wishlisted games get a gold
outline and a gift badge.

![A Humble bundle page with owned and wishlisted games marked](store-assets/screenshots/1-bundle.png)

![The Humble store list view](store-assets/screenshots/2-store.png)

![The Humble on-sale page](store-assets/screenshots/3-on-sale.png)

## Where it works

- Game, book and software bundle pages
- Humble Choice
- The Humble Store, its sale and genre pages, and search
- Your Humble library, including the games inside each bundle you bought
- Your keys page

## How to use it

1. Click the SteamChecker icon in your toolbar and click **Log in**.
2. Sign in to [foxslash.com](https://foxslash.com/) with Steam, or with an email
   account that has Steam linked.
3. Open any Humble page. That's it.

If nothing gets marked, your Steam game details are probably private. Set
"Game details" to Public in your Steam profile's privacy settings.

Humble sometimes names games differently than Steam does. I keep a list of
aliases on foxslash and update it when new bundles come out, and the extension
picks up the changes without an update. If a game you own isn't being marked,
open an issue here and let me know. Steam DLC collections (Season Pass,
Collector's Edition, that kind of thing) aren't matched yet.

## Installing from GitHub

You can also grab a zip from [Releases](https://github.com/Zortrox/steamchecker/releases)
instead of using a store:

- **Chrome, Edge, Brave:** use `steamchecker-chrome-unpacked.zip`. Unzip it,
  open `chrome://extensions`, turn on Developer mode, click **Load unpacked**
  and pick the unzipped folder.
- **Firefox:** use `steamchecker-firefox.zip`. Unsigned add-ons only load
  temporarily (`about:debugging`), so the Firefox Add-ons version is the better
  option.

Use the `-unpacked` zip for Load unpacked, not `steamchecker-chrome.zip`. That
one is the store upload. Loaded by hand it gets a different extension ID on
every machine, and foxslash won't sign it in ("Couldn't open the foxslash
sign-in page"). The unpacked zip always gets the same ID, so sign-in works.

## Privacy

The extension uses your foxslash account and its linked Steam ID to load your
owned games and wishlist. Game titles on Humble pages are matched in your
browser and never sent anywhere. The sign-in token stays in the extension's
local storage.

## Development

```bash
bun install
bun run dev             # load dist/ as an unpacked extension
bun run test
bun run build           # extension-chrome.zip and extension-firefox.zip
bun run build:unpacked  # dist-unpacked/: live foxslash, fixed ID for sign-in
bun run lint:firefox
bun run test:e2e
```

Humble changes its site a lot. The page selectors are served by foxslash (with
a bundled copy as a fallback), so most fixes don't need a new release. See
[docs/remote-config.md](docs/remote-config.md) and
[src/config/CLAUDE.md](src/config/CLAUDE.md) for how they work.

Sign-in is documented in [docs/sign-in.md](docs/sign-in.md).

## Releases

Pushing a `feat:` or `fix:` commit to `main` cuts a release and sends it to the
Chrome Web Store, Firefox Add-ons and Edge Add-ons. Each release on GitHub has
four zips:

| Zip | For |
| --- | --- |
| `steamchecker-chrome.zip` | Chrome Web Store and Edge Add-ons uploads |
| `steamchecker-chrome-unpacked.zip` | Load unpacked in Chrome, Edge or Brave |
| `steamchecker-firefox.zip` | Firefox Add-ons |
| `steamchecker-source.zip` | Source for the Firefox review |

Store setup and secrets are in [docs/publishing.md](docs/publishing.md).

## Building from source

These steps produce the exact files in the published zips. (Firefox reviewers:
the add-on is `dist-firefox/`.)

### Requirements

- **OS:** Linux or macOS. Releases are built on Ubuntu 26.04. On Windows, use
  WSL.
- **Bun 1.4.5.** Releases are built with it (1.2.11 gives identical output).
  Install that version with:

  ```bash
  curl -fsSL https://bun.sh/install | bash -s "bun-v1.4.5"
  ```

  Then open a new shell, or run `export PATH="$HOME/.bun/bin:$PATH"`, and check
  with `bun --version`.
- **Node.js 26.** Vite runs under Node (22 gives identical output). Install it
  from <https://nodejs.org/> or with a version manager, like `nvm install 26`.
- **zip** (Info-ZIP 3.0): `sudo apt install zip` on Debian/Ubuntu, already on
  macOS.

Nothing else is needed, and nothing is downloaded after `bun install`. All
dependency versions are locked in `bun.lock`.

### Build

```bash
./build-for-review.sh
```

The script checks for the tools above and then runs:

1. `bun install --frozen-lockfile`, which installs the exact versions in
   `bun.lock`.
2. `bun run build`, which typechecks with `tsc`, bundles with Vite into
   `dist/`, runs `postbuildfixes.ts` and zips the result. `postbuildfixes.ts`
   removes `use_dynamic_url` from the manifest and writes the Firefox copy to
   `dist-firefox/`. The only difference in that copy is `background.scripts`
   in place of `background.service_worker`.

You end up with `dist-firefox/` and `extension-firefox.zip` for Firefox, and
`dist/` and `extension-chrome.zip` for Chrome and Edge. To check against the
published add-on, unzip it and run `diff -r dist-firefox <unzipped folder>`.
