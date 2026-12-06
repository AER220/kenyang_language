# GitHub Pages is unreachable from Cameroon

**6 December 2026.** Read this before any work on hosting, the publish
workflow, say.js, or where the audio is served from.

---

## What was tested

A real person in Cameroon, on an iPhone in Safari, on a network where other
websites open normally. Four links, tested one after another, with screenshots:

| URL | Result |
|---|---|
| `https://nepem.org` | blank, never loads |
| `https://nepem.org/say.js` | blank, never loads — and this is a 9 KB text file |
| `https://aer220.github.io/kenyang_language/` | blank, never loads |
| `https://nepem.onrender.com` | **works perfectly** |

Safari showed an empty dark screen with the progress bar barely started. That is
the HTML never arriving, not a slow page.

## What this means

**GitHub Pages cannot be reached from that network. Render can.**

It is not the custom domain: `aer220.github.io` is GitHub's own address and it
fails identically. It is not DNS, not page weight, not the fonts, and not
anything in the page — a 9 KB text file from the same server also fails.

## What was ruled out, and at what cost

Before this was understood, two real problems were found and fixed. Both were
worth fixing. **Neither could ever have helped**, because nothing was arriving:

- **27 Nov:** the Google Fonts stylesheet in `<head>` had no timeout, so if
  `fonts.googleapis.com` stalled the page never painted at all. Gentium is now
  self-hosted and subset, 208 KB → 111 KB. (`d1e11be`)
- **27 Nov:** first load was 3.4 MB, of which 3 MB was scene pictures being
  downloaded into hidden views on every visit. Now lazy and compressed: first
  load 286 KB, loading stops at 6.7 s instead of 69.5 s. (`011a0ef`)

## The consequence nobody had noticed

**The chat on Render loads `say.js` and every audio recording from
`nepem.org`.**

So in Cameroon the chat has been working with **no audio at all**. Ed's voice —
the thing the whole project exists for — has never reached the people it is for.
The chat looks fine, the words appear, and nothing plays.

This is the most urgent part of the problem. The site can wait a few days; a
Kenyang tutor with no Kenyang voice cannot.

## Where things are served from today

| what | host | reachable from Cameroon |
|---|---|---|
| nepem.org: the page, say.js, audio, scene pictures, fonts | GitHub Pages | **no** |
| nepem.onrender.com: the Streamlit chat | Render | yes |
| the recordings' live manifest, contributors | Supabase | untested |
| the analytics beacon | Cloudflare | untested |

Supabase and Cloudflare have not been tested from Cameroon. Worth checking
before assuming either works.

## Options, none chosen yet

- **Cloudflare in front of nepem.org**, proxying GitHub Pages, so visitors reach
  Cloudflare's IPs rather than GitHub's. Keeps the repo, the workflow and the
  domain. Free. Likely to work, unproven.
- **Cloudflare Pages**, deploying from the same repo. Free.
- **Netlify or Vercel**, same idea.
- **Render**, which is the only host with evidence that it works there. The chat
  already runs on it.

**Proven-reachable beats theoretically-better.** Anything chosen must be
retested from Cameroon before it is believed.

## The rule this leaves behind

**Nothing about reach is known until someone on a Cameroonian phone has tried
it.** Not page weight, not uptime checks, not how it behaves in the US.

Every hosting change, and anything that adds a new third-party host, gets
retested there before it is assumed to work. The contact who ran these tests is
Letis.
