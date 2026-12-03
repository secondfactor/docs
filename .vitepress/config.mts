import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "vitepress";

// The client app and the API the site links to. The pages are written against
// the production API, so a build with no variables set describes production.
// The variable names are the ones the dashboard's own frontend build uses, for
// a build that should point elsewhere. `||` rather than `??`, because a CI build
// that passes through an unset repository variable sets it to an empty string.
const prodApiUrl = "https://api.secondfactor.ai";
const appUrl = (process.env.VITE_WEB_URL || "https://app.secondfactor.ai").replace(/\/$/, "");
const apiUrl = (process.env.VITE_API_URL || prodApiUrl).replace(/\/$/, "");
// The marketing site, which has a single production origin.
const siteUrl = "https://secondfactor.ai";

// The pages. They are a copy of `api_docs/` in the secondfactor.ai repository,
// which the dashboard's Docs tab renders, so a change to one belongs in the
// other too (see README.md).
const contentDir = path.resolve(__dirname, "../content");

/**
 * Points a page's API addresses at the API this build is for. The pages name
 * the production origin, which keeps them correct on GitHub and as raw
 * markdown, and a UAT or local build swaps in its own. The MCP address in
 * particular must match the API it signs in to, or the OAuth audience check
 * refuses the connection.
 *
 * The SDK pages (`sdk-*.md`) are left alone: their production origin is the
 * SDKs' compiled-in default `baseUrl`, which no docs build changes.
 *
 * @param file The page's file name inside `content/`, such as `mcp.md`.
 * @param text Any text taken from that page.
 * @returns The text with every production API origin replaced by `apiUrl`.
 */
function withApiUrl(file: string, text: string): string {
  return file.startsWith("sdk-") ? text : text.replaceAll(prodApiUrl, apiUrl);
}

/** Reads one flat `key: value` from a page's frontmatter. */
function field(source: string, key: string): string | undefined {
  return new RegExp(`^${key}:\\s*(.+)$`, "m").exec(source)?.[1].trim();
}

// Every page in the order its `order` frontmatter asks for, as the Docs tab
// lists them. `source` is the whole file with its API addresses pointed at this
// build's API, and `markdown` is the same without its frontmatter, which is what
// the copy buttons hand to a reader.
const pages = fs
  .readdirSync(contentDir)
  .filter((file) => file.endsWith(".md"))
  .map((file) => {
    const source = withApiUrl(file, fs.readFileSync(path.join(contentDir, file), "utf8"));
    return {
      file,
      source,
      text: field(source, "title") ?? file,
      link: file === "README.md" ? "/" : `/${file.replace(/\.md$/, "")}`,
      order: Number(field(source, "order") ?? Infinity),
      markdown: source.replace(/^---\n[\s\S]*?\n---\n+/, ""),
    };
  })
  .sort((a, b) => a.order - b.order);

// The tab label for each language a request example is written in. A run of
// two or more adjacent code blocks in these languages is one request shown
// several ways, and renders as one block with a tab per language.
const exampleLanguages: Record<string, string> = {
  bash: "cURL",
  python: "Python",
  js: "Node.js",
  java: "Java",
  rust: "Rust",
  go: "Go",
};

// The overview's copy buttons hand over the whole reference in one file, so an
// agent given it needs nothing else.
const fullReference = pages.map((page) => page.markdown.trim()).join("\n\n---\n\n");

export default defineConfig({
  title: "SecondFactor Docs",
  titleTemplate: ":title · SecondFactor Docs",
  description: "Send a one-time passcode and verify the code your user types back.",
  srcDir: contentDir,
  // README.md is the overview, served at the site root.
  rewrites: { "README.md": "index.md" },
  cleanUrls: true,
  markdown: {
    config: (md) => {
      // The pages stay plain markdown, which GitHub and the dashboard's Docs
      // tab render as consecutive blocks. Here each run of request
      // examples is wrapped in the tokens VitePress's own `::: code-group`
      // container produces, with the tab label as the block's `[title]`, so
      // its renderer draws the tabs.
      md.core.ruler.after("block", "request-tabs", (state) => {
        const tokens = state.tokens;
        const isExample = (i: number) =>
          tokens[i]?.type === "fence" && Object.hasOwn(exampleLanguages, tokens[i].info.trim());
        for (let start = 0; start < tokens.length; start++) {
          let end = start;
          while (isExample(end)) end++;
          if (end - start < 2) continue;
          for (let i = start; i < end; i++) {
            const lang = tokens[i].info.trim();
            tokens[i].info = `${lang} [${exampleLanguages[lang]}]`;
          }
          const open = new state.Token("container_code-group_open", "div", 1);
          const close = new state.Token("container_code-group_close", "div", -1);
          open.block = close.block = true;
          tokens.splice(end, 0, close);
          tokens.splice(start, 0, open);
          start = end + 1;
        }
      });
      // The sections between `<!-- tabs -->` and `<!-- /tabs -->` show as one
      // block with a tab per section, each tab named by its heading. A section
      // starts at each heading of the same level as the first one inside the
      // markers, so smaller headings stay inside their tab. The comments are invisible on GitHub and in the raw markdown,
      // where the sections read in order. The markup is VitePress's own code
      // group with a `.vp-block` per section, so its click handler switches the
      // tabs; `section-tabs` in brand.css styles them for prose.
      let tabGroups = 0;
      md.core.ruler.push("section-tabs", (state) => {
        const tokens = state.tokens;
        const isMarker = (i: number, name: string) =>
          tokens[i]?.type === "html_block" && tokens[i].content.trim() === `<!-- ${name} -->`;
        const html = (content: string) => Object.assign(new state.Token("html_block", "", 0), { content });
        for (let start = 0; start < tokens.length; start++) {
          if (!isMarker(start, "tabs")) continue;
          let end = start + 1;
          while (end < tokens.length && !isMarker(end, "/tabs")) end++;
          if (end === tokens.length) break;

          const level = tokens.slice(start + 1, end).find((token) => token.type === "heading_open")?.tag;
          const group = `section-tabs-${tabGroups++}`;
          const labels: string[] = [];
          const blocks: typeof tokens = [];
          for (let i = start + 1; i < end; i++) {
            if (tokens[i].type === "heading_open" && tokens[i].tag === level) {
              if (labels.length) blocks.push(html("</div>\n"));
              blocks.push(html(`<div class="vp-block${labels.length ? "" : " active"}">\n`));
              labels.push(tokens[i + 1].content);
              i += 2; // The heading's text and its closing token.
            } else {
              blocks.push(tokens[i]);
            }
          }
          if (labels.length) blocks.push(html("</div>\n"));

          const tabs = labels
            .map((label, i) => {
              const id = `${group}-${i}`;
              const text = md.utils.escapeHtml(label);
              return `<input type="radio" name="${group}" id="${id}"${i ? "" : " checked"}><label data-title="${text}" for="${id}">${text}</label>`;
            })
            .join("");
          const replacement = [
            html(`<div class="vp-code-group section-tabs"><div class="tabs">${tabs}</div><div class="blocks">\n`),
            ...blocks,
            html("</div></div>\n"),
          ];
          tokens.splice(start, end - start + 1, ...replacement);
          start += replacement.length - 1;
        }
      });
      // `rewrites` moves the page but not the links to it: point `./README.md`
      // links at the root before VitePress resolves them.
      md.core.ruler.push("readme-links", (state) => {
        for (const token of state.tokens) {
          for (const child of token.children ?? []) {
            const href = child.type === "link_open" && child.attrGet("href");
            if (href) child.attrSet("href", href.replace(/^\.\/README\.md/, "./index.md"));
          }
        }
      });
      // The rendered page names this build's API, as `pages` does for the copy
      // buttons and the raw markdown (see withApiUrl).
      md.core.ruler.push("api-url", (state) => {
        const file: string = state.env.relativePath ?? "";
        for (const token of state.tokens) {
          if (token.type === "fence") token.content = withApiUrl(file, token.content);
          for (const child of token.children ?? []) {
            if (child.type === "text" || child.type === "code_inline") child.content = withApiUrl(file, child.content);
            const href = child.type === "link_open" && child.attrGet("href");
            if (href) child.attrSet("href", withApiUrl(file, href));
          }
        }
      });
    },
  },
  // Hands each page its own markdown for the copy buttons (see
  // theme/CopyButtons.vue), and the overview the whole reference.
  transformPageData(pageData) {
    const page = pages.find((p) => p.file === pageData.filePath);
    if (!page) return;
    const whole = page.file === "README.md";
    pageData.frontmatter.copy = { markdown: whole ? fullReference : page.markdown, whole };
  },
  // Publishes the source files beside the pages, so `/send-otp.md` serves the
  // raw markdown. The pages link to each other as `./send-otp.md`, so an agent
  // reading one of these files can fetch the pages it links to as written. Each
  // file names this build's API, like the rendered page.
  buildEnd({ outDir }) {
    for (const { file, source } of pages) fs.writeFileSync(path.join(outDir, file), source);
  },
  head: [["link", { rel: "icon", href: "/favicon.png" }]],
  themeConfig: {
    // The dark mark is the white tile cut from the landing page's
    // logo-white.png, the only light-on-dark version of the mark we have.
    logo: { light: "/logo.png", dark: "/logo-dark.png" },
    siteTitle: "SecondFactor Docs",
    // The SDK pages (`sdk-*.md`) get their own group below the HTTP reference.
    sidebar: [
      {
        text: "API reference",
        items: pages.filter(({ file }) => !file.startsWith("sdk-")).map(({ text, link }) => ({ text, link })),
      },
      {
        text: "SDKs",
        items: pages.filter(({ file }) => file.startsWith("sdk-")).map(({ text, link }) => ({ text, link })),
      },
    ],
    outline: [2, 3],
    search: { provider: "local" },
    nav: [{ text: "Dashboard", link: `${appUrl}/dashboard` }],
    // Read by theme/SiteFooter.vue. The columns mirror the footer on
    // secondfactor.ai, with "Docs" pointing at this site.
    footer: {
      columns: [
        [
          { text: "Home", link: `${siteUrl}/` },
          { text: "Channels", link: `${siteUrl}/channels/` },
          { text: "Pricing", link: `${siteUrl}/pricing/` },
          { text: "Docs", link: "/" },
          { text: "Blog", link: `${siteUrl}/blog/` },
        ],
        [
          { text: "SMS", link: `${siteUrl}/channels/sms/` },
          { text: "WhatsApp", link: `${siteUrl}/channels/whatsapp/` },
          { text: "Viber", link: `${siteUrl}/channels/viber/` },
          { text: "RCS", link: `${siteUrl}/channels/rcs/` },
        ],
        [
          { text: "Support", link: `${siteUrl}/support/` },
          { text: "Privacy Policy", link: `${siteUrl}/privacy/` },
          { text: "Terms and Conditions", link: `${siteUrl}/terms/` },
        ],
      ],
      linkedin: "https://www.linkedin.com/company/secondfactorai/home",
      llms: `${apiUrl}/llms.txt`,
    },
  },
  vite: {
    // Static files sit at the repository root rather than inside `content/`,
    // so `content/` holds only the pages and stays a plain copy of `api_docs/`.
    publicDir: path.resolve(__dirname, "../public"),
    resolve: {
      // VitePress's way to replace one of its theme's own components. The
      // outline beside each page is drawn by ours (see OutlineTrack.vue).
      alias: [
        {
          find: /^.*\/VPDocAsideOutline\.vue$/,
          replacement: path.resolve(__dirname, "theme/OutlineTrack.vue"),
        },
      ],
    },
  },
});
