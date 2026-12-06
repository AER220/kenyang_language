# GitHub Pages is unreachable from Cameroon

**6 December 2026.** Read this before any work on hosting, the publish
workflow, say.js, or where the audio is served from.

---

## Resolution (6 December 2026, the same day)

**The site was not moved.** nepem.org was already registered through Cloudflare, but
all nine of its DNS records were set to "DNS only" (the grey cloud), so the name
resolved straight to GitHub's IP addresses, the ones Cameroon cannot reach. Ed switched
all nine to "Proxied" (the orange cloud), with SSL/TLS set to Full. Visitors now reach
Cloudflare's addresses, and Cloudflare fetches the pages from GitHub Pages behind the
scenes. No code, no workflow change, no nameserver change: the repo, the publish
workflow and the custom domain are exactly as they were.

nepem.org serves through Cloudflare (responses carry `server: cloudflare`), confirmed
from the US. **It is not yet confirmed from Cameroon**, and by the rule at the foot of
this file it is not known to work there until someone on a Cameroonian phone has opened it.

The Render fix stays (`3b37751`): the chat now serves say.js, the recordings and Gentium
from Render itself, so it does not depend on nepem.org at all. It is redundancy, if
GitHub or the proxy ever has trouble.

**Two Cloudflare accounts.** The real one, which holds the nepem.org zone that is now
proxied, is under Ed's Gmail account. A second account was created by mistake during
diagnosis, by signing in with GitHub; it holds an inert duplicate zone for nepem.org that
nothing points at. Changes go in the Gmail account. The duplicate can be deleted.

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

## Where things are served from (as at the resolution)

| what | host | reachable from Cameroon |
|---|---|---|
| nepem.org: the page, say.js, audio, scene pictures, fonts | GitHub Pages, behind Cloudflare's proxy | untested since the switch |
| nepem.onrender.com: the chat, and its say.js, audio and fonts | Render | yes (the chat); its own audio untested |
| contributors' submissions and recordings; the speakers' manifest | Supabase (behind Cloudflare) | untested |
| the analytics beacon | Cloudflare | untested |

Before the switch, these were GitHub Pages direct (blocked) and Render (working). Today
nepem.org, Supabase and the beacon all answer from Cloudflare's network, so if one works
from Cameroon the others probably do too. Probably is not known: each has to be opened
there.

## Options considered before the resolution (not needed now)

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
