# AI Image Gallery

Find a picture by its colour, or by what's in it. Add your own photos and Google Gemini describes them, so you can search those too.

![The gallery, with a strip of every colour in the collection above rows of paintings](docs/home.webp)

Opening a picture fills the page with its main colour:

![A painting on a page that matches its main colour, next to its description, tags and palette](docs/picture.webp)

## What it does

- **Search by colour.** The strip shows every colour in the collection. Slide along it to see the closest pictures.
- **Search by content.** Words match titles, artists, descriptions and tags.
- **Describe your photos.** Gemini writes a sentence and a few tags for each photo you add.
- **No account needed.** Photos you add stay in your browser.

## How it works

```mermaid
flowchart LR
  photo[Your photo] --> resize[Resize and read colours]
  subgraph Browser
    resize --> store[(IndexedDB)]
    store --> search[Search by word or colour]
  end
  resize -->|small JPEG, only if you agree| fn[Netlify Function]
  fn --> gemini[Gemini]
  gemini -->|description and tags| store
```

A few decisions worth explaining:

- **Colours are measured, not guessed.** [`palette.ts`](src/lib/palette.ts) counts pixels and compares them in OKLab, a colour space where distance matches what people see. Asking a language model for hex codes gives plausible but wrong answers.
- **The API key stays on the server.** The browser only talks to [`describe.ts`](netlify/functions/describe.ts), which checks the file, limits each visitor to 12 requests a minute and stores nothing.
- **Visitors choose whether to use AI.** On Gemini's free tier, Google may keep photos and have people review them, so the app asks first. Resizing a photo also removes its location data.
- **Everything works without AI.** With no API key, or if Gemini is down, colour search and the sample gallery still work.

## Run it

You need Node.js 22.18 or newer.

```bash
npm install
npm run dev
```

This runs everything except AI descriptions. To include those, copy `.env.example` to `.env`, add a [Gemini API key](https://aistudio.google.com/apikey) and run the site through Netlify's CLI:

```bash
npx netlify-cli dev
```

| Command | What it does |
| --- | --- |
| `npm test` | Runs the unit tests |
| `npm run lint` | Checks the code style |
| `npm run build` | Checks types and builds the site into `dist` |
| `npm run samples` | Rebuilds the sample gallery from `scripts/samples.json` |

## Put it online

1. In Netlify, choose **Add new project**, then **Import an existing project**, and pick this repository. The settings come from `netlify.toml`.
2. Under **Project configuration → Environment variables**, add `GEMINI_API_KEY`.
3. Deploy again so it picks up the key.

Google doesn't allow the free tier to serve visitors in the EEA, Switzerland or the UK, so descriptions are switched off there. If your key has billing enabled, set `GEMINI_PAID_TIER` to `true` to switch them on.

## Built with

React, TypeScript, Vite, Netlify Functions, the Google Gen AI SDK, IndexedDB and Vitest.

The sample pictures are public-domain (CC0) works from the [Cleveland Museum of Art](https://www.clevelandart.org/open-access). Their descriptions were written with Claude and are stored in the repository.
