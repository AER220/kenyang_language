# Two jobs for Nɛpɛm

Do them in order. Job 1 is small and independent. Job 2 is the biggest change
since the audio player went in, and it has a prerequisite I must clear first.

---

# JOB 1: make the audio impossible to miss

Three separate people have now used nepem.org and not realised the recordings
exist. A professor read the whole page carefully, asked how to pronounce a word,
and the chat could not tell her. She only learned there was audio when I told
her. The hint line under the builder was not enough.

There are two separate failures. Fix both.

## 1a. The chat cannot answer a pronunciation question

When someone asks "how do I pronounce this" or "how do I say this", Nɛpɛm
currently answers as if there is no audio. But a recording may exist for that
exact word.

Change the system prompt in `streamlit_app.py` so that:

- When Nepem teaches or mentions a Kenyang word, and that word has a recording,
  the reply tells the learner they can tap it to hear it said aloud.
- When someone asks how to pronounce a word, Nepem says plainly whether a
  recording exists. If it does, point them at tapping it. If it does not, say
  so honestly rather than attempting a description.
- Nepem must NEVER describe how a word sounds by inventing a phonetic
  respelling. No "eh-KET". If there is no recording and no written note in the
  knowledge base, the honest answer is that it is not recorded yet.

The chat does not currently know which words have recordings. Tell me how you
propose to give it that knowledge, before you build it. Options I can see:
reading the manifest server-side and naming the recorded words in the prompt, or
a simpler rule stated in the prompt. Weigh the cost: the manifest is ~107 words
now and will grow, and everything in the prompt rides on every question.

## 1b. An underline is not an obvious affordance

On a touch screen there is no hover and no cursor change, so a gold dotted
underline is the only signal, and it reads as emphasis or a link rather than
"this makes a sound".

Propose the smallest change that makes it unmistakable. Consider a small speaker
glyph on recorded words rather than only an underline, and whether that would be
too noisy when many words in a sentence are recorded. Also consider a one-time
pointer on a first visit that demonstrates one word.

Tell me your recommendation and why before building. Do not change the gold
colour or the tone of any wording.

---

# JOB 2: let other speakers record

Right now I am the only person who can add a recording, because every step needs
me: record, name the file, commit it, write the JSON row. I want other Kenyang
speakers to record words, and I want approving one to be a single action that
puts it straight into the site, with no naming, uploading or JSON from me.

## Before you build anything

**Do not start until I confirm the Supabase row-level security policy on the
submissions table.** A voice recording is more personal than a name. If the
`anon` key can read that table, every contributor recording is public the moment
it is submitted, and the anon key is published in index.html. Ask me for that
confirmation and wait.

## What I want

1. A speaker opens the Teach form, sees a word Nepem does not know, records
   themselves saying it in the browser, and submits.
2. They can also submit the English meaning as text, as they can now.
3. The submission is stored with: the audio, who sent it, which word, and a
   pending status.
4. I listen on the Review page and approve or reject it. That is the only step
   that stays mine.
5. On approval, the word becomes tappable for everybody, on the main page and in
   the chat, with no git push.

## The architecture question, and why it matters

Audio currently lives in the repo and the manifest is a static file built by
`build_audio_manifest.py`. A contributor cannot commit to the repo, so approved
contributor audio has to live where the site can read it without a push.
Supabase already holds submissions and has file storage.

That means `say.js` would merge two sources: the static manifest from git (my
107 recordings) and a live list of approved contributor audio.

Before writing code, tell me:

- Whether merging two sources in `say.js` is the right call, or whether there is
  a simpler approach I am not seeing.
- What happens to audio on the page if Supabase is unreachable. The static
  manifest must keep working on its own; contributor audio going quiet is
  acceptable, my 107 going quiet is not.
- Browser recording produces webm or similar, not mp3. Say what format
  MediaRecorder will actually give us, whether every target browser can play it
  back, and whether anything needs converting. Do not assume.
- How a contributor recording is matched to a word. The filename convention I
  use by hand does not apply here.
- Whether the Review page can play a pending recording before I approve it.
  Approving audio I have not heard would defeat the whole point.

## Rules that do not bend

- **Nothing reaches a learner before I have heard it.** Pending audio is never
  playable on the main site or in the chat.
- **No synthesised audio, ever.** Only real recordings by real speakers.
- **A recording is personal data.** The privacy cards on index.html were just
  rewritten to match what the code does. If this feature stores voices, those
  cards are wrong again. Tell me exactly what new sentence each affected card
  needs, and do not ship the feature without it.
- **Consent must be explicit on the form.** The person recording must be told,
  before they record, that their voice may be played publicly on the site and
  that a name they give is shown publicly. Draft that wording for me to approve;
  do not write it into the page yourself.
- Do not change anything about how my own 107 recordings work.

Answer the questions above first. Build nothing until I have replied.
