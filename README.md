# SecondFactor Docs

The public API documentation for SecondFactor, built with
[VitePress](https://vitepress.dev) into a static site that can be hosted
anywhere (Cloudflare Pages, GitHub Pages, any static file server).

## Running it

Node 18 or newer, VitePress's minimum.

```bash
npm install
npm run dev       # live-reloading development server
npm run build     # static site in .vitepress/dist/
npm run preview   # serve the built site on http://localhost:4301
```

The site describes production by default. The pages are written against
`https://api.secondfactor.ai`, and a build with no variables set shows them as
written. Two optional environment variables, the same ones the dashboard's
frontend build uses, point a build elsewhere. An empty value counts as unset.

| Variable | Used for | Default |
|---|---|---|
| `VITE_WEB_URL` | The "Dashboard" link in the header. | `https://app.secondfactor.ai` |
| `VITE_API_URL` | Every API address in the pages other than the SDK pages, in the rendered pages, the copy buttons and the raw markdown, and the `llms.txt` link in the footer. | `https://api.secondfactor.ai` |

The build rewrites the exact origin `https://api.secondfactor.ai` wherever it
appears, so write new pages with that origin and the other environments follow.
The SDK pages keep it, because there it is the SDKs' compiled-in default
`baseUrl`, which does not change with the docs build. For local development
against a backend on port 8000, run `VITE_API_URL=http://localhost:8000 npm run dev`.
The deploy workflow passes both variables from the repository's Actions
variables.

## Layout

| Path | What lives there |
|---|---|
| `content/` | The pages, one markdown file each. `README.md` is the Getting started page at the site root. |
| `public/` | Logos and the favicon, served as they are. |
| `.vitepress/config.mts` | Site configuration: sidebar order, request-example tabs, copy-button data, raw markdown publishing, header and footer links. |
| `.vitepress/theme/` | The theme: brand colours and fonts (`brand.css`), the copy buttons, the footer and the language-tab sync. |

## Writing pages

- Each page has `title`, `description` and `order` frontmatter. The sidebar
  lists pages by `order`.
- Link between pages as `./send-otp.md#section`. The links work on GitHub, in
  the dashboard and on this site.
- A request example is a run of adjacent code blocks in `bash`, `python`, `js`,
  `java`, `rust` and `go`, in that order. This site shows the run as one block
  with a tab per language; anywhere else it reads as consecutive blocks.
- Sections that are alternatives, such as one per client, can sit between
  `<!-- tabs -->` and `<!-- /tabs -->` comments. This site shows them as one
  block with a tab per section, named by its heading; anywhere else the
  comments are invisible and the sections read in order.
- Keep the pages plain GitHub-flavoured markdown, with no VitePress-only syntax,
  because the dashboard renders the same files.

## Keeping in step with the dashboard

`content/` is a copy of `api_docs/` in the
[secondfactor.ai](https://github.com/lambda-payments/secondfactor.ai)
repository, which the dashboard's Docs tab bundles. A change to a page belongs
in both places until the dashboard reads its docs from here.

The SDK pages (`content/sdk-*.md`) are the exception: they live only here, and
are updated when a release of `secondfactor-node`, `secondfactor-python`,
`secondfactor-js`, `secondfactor-react-native`, `secondfactor-flutter`,
`secondfactor-ios` or `secondfactor-kotlin` changes the public API.

The AI assistants page (`content/mcp.md`) also lives only here. The dashboard
no longer renders `api_docs/`, so it has no copy there. The dashboard's own
guide at `/dashboard/integrate/mcp` covers the same facts in the same words,
and a change to one belongs in the other.
