# Spectra

**An AI image gallery you can search by colour or by content.**

[![Live demo](https://img.shields.io/badge/live_demo-spectra--gallery.netlify.app-1a4549)](https://spectra-gallery.netlify.app)
[![CI](../../actions/workflows/ci.yml/badge.svg)](../../actions/workflows/ci.yml)

**Try it: [spectra-gallery.netlify.app](https://spectra-gallery.netlify.app)**. No sign-up needed.

[![The Spectra home page: a red twilight sky fills the screen behind a glass dock that holds a strip of every colour, a lens and a search box](docs/home.webp)](https://spectra-gallery.netlify.app)

Spectra measures the colours in every image and uses Google Gemini to describe what each one shows. You can slide a lens along a spectrum built from the whole collection, and the closest picture fills the screen, or search in plain words. The demo opens with 24 public-domain artworks, and you can add your own photos without creating an account.

Opening an image lights the page with its own colours:

![A painting of flowers in a page lit by its orange tones, beside a glass panel with its description, tags and palette](docs/picture.webp)

## Features

- **Colour search:** finds images by how similar their colours look, with the closest first.
- **Content search:** matches titles, artists, descriptions and tags.
- **AI descriptions:** Gemini writes a sentence and a set of tags for each photo you add.
- **Liquid glass interface:** the controls are panes of glass that bend whatever moves behind them.
- **Similar images:** suggests related images based on shared tags and colours.
- **Private by default:** photos stay in your browser, and none are sent to the AI without your consent.
- **Accessible:** works by keyboard, keeps text readable on any picture, and respects reduced-motion, reduced-transparency and contrast settings.

## Architecture

```mermaid
flowchart LR
  photo[Photo] --> process[Resize and extract palette]
  subgraph Browser
    process --> store[(IndexedDB)]
    store --> search[Colour and text search]
  end
  process -->|small JPEG, with consent| fn[Netlify Function]
  fn --> gemini[Gemini API]
  gemini -->|description and tags| store
```

| Layer | Technology |
| --- | --- |
| Interface | React, TypeScript, Vite |
| Storage | IndexedDB |
| API | Netlify Functions |
| AI | Google Gemini, with structured JSON output |
| Quality | Vitest, ESLint, GitHub Actions |

## Engineering decisions

**Colours are measured, not generated.** Language models give plausible but unreliable hex codes. [`palette.ts`](src/lib/palette.ts) counts pixels instead and compares them in OKLab, a colour space where distance closely matches what people see.

**The glass is physics, not a picture of glass.** [`glass.ts`](src/lib/glass.ts) works out how a rounded rim refracts light and turns that into an SVG displacement map, with no extra libraries. Only Chromium browsers can bend a page this way, so others get frosted glass.

**Any picture can sit behind the text.** [`tone.ts`](src/lib/tone.ts) measures the pixels behind the headline, chooses black or white text, and adds only as much veil as it needs to stay readable.

**The API key never reaches the browser.** All AI requests go through [`describe.ts`](netlify/functions/describe.ts), which validates each request and stores nothing.

**Photos are processed on the device.** Images are resized in the browser before anything is sent, which keeps requests small and fast.

**The AI is optional.** If Gemini is unavailable, or a visitor declines, the gallery and colour search still work.

**No database to maintain.** Keeping photos in the browser means there are no accounts to secure and no user data on a server.

## Security and privacy

| Risk | Protection |
| --- | --- |
| Leaked API key | The key is a secret environment variable, used only on the server |
| Overuse of the AI quota | Netlify limits each visitor to about 12 requests a minute, and requests from other websites are refused |
| Harmful uploads | Only JPEG data up to 1.5 MB is accepted, and it is never written to disk |
| Script injection | A strict Content Security Policy applies, and AI output is always shown as plain text |
| Exposed personal data | Photos stay in the visitor's browser, location data is removed and AI use needs consent |

On Gemini's free tier, Google may keep submitted photos and have people review them. The app tells visitors this before they send anything.

## Getting started

You need Node.js 22.18 or newer.

```bash
npm install
npm run dev
```

This runs everything except AI descriptions. To include them, copy `.env.example` to `.env`, add a [Gemini API key](https://aistudio.google.com/apikey) and start the app with Netlify's CLI:

```bash
npx netlify-cli dev
```

### Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | For AI descriptions | Authenticates requests to Gemini |
| `GEMINI_MODEL` | No | Overrides the default model, `gemini-3.5-flash-lite` |
| `GEMINI_PAID_TIER` | No | Set to `true` if the key's project has billing enabled |

Google doesn't allow its free tier to serve visitors in the EEA, Switzerland or the UK, so AI descriptions are switched off there unless `GEMINI_PAID_TIER` is `true`.

### Commands

| Command | Purpose |
| --- | --- |
| `npm test` | Run the unit tests |
| `npm run lint` | Check the code with ESLint |
| `npm run build` | Check types and build for production |
| `npm run samples` | Rebuild the sample collection |

## Deployment

The site deploys to Netlify from `main`, using the settings in [`netlify.toml`](netlify.toml). To run your own copy, import the repository into Netlify and add `GEMINI_API_KEY` under **Project configuration → Environment variables**.

## Credits

The sample artworks are in the public domain (CC0) and come from the [Cleveland Museum of Art Open Access collection](https://www.clevelandart.org/open-access). Their descriptions were written with Claude.
