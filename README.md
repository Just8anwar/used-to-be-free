# Used To Be Free

The weekly flyer of app features that cost nothing, until they did.

**See it: https://just8anwar.github.io/used-to-be-free/**

Every deal has a price sticker. Peel it back and there is the old price: FREE. Every deal also has a source that was opened and checked, and the date its price was seen.

- **Know one that is missing?** [Send in a rip-off](../../issues/new?template=submit.yml)
- **Something wrong?** [Report a mistake](../../issues/new?template=fix.yml)
- **Running the shop?** Read [GUIDE.md](GUIDE.md)

## Run it on your computer

You need [Node.js](https://nodejs.org) 20 or newer.

```
npm install
npm run build
npm run serve
```

Then open http://localhost:4173. `npm test` runs the checks.

## How it works

Each deal is one small file in `data/entries/`. `build.mjs` turns them into plain HTML pages and draws a share image for each one. There is no framework and no database. GitHub builds and publishes the site every time something changes on `main`.

Not connected to any company named on the site. Fonts: Alumni Sans, Libre Franklin and Sometype Mono, all under the SIL Open Font License (see `assets/fonts`).

## Licence

The code and entries are under the [MIT licence](LICENSE). The fonts keep their own licence.
