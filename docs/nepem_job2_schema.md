# Job 2 addendum: the data design

Read this before building Job 2. It changes the storage design in your plan.

I am thinking about where this ends up, not just the first version: many speakers
recording the same word, spellings that get corrected after a recording exists,
and eventually a corpus big enough to train a speech model on. The schema is
cheap to get right now and expensive to migrate later, so get it right now even
though the first version's interface stays simple.

---

## Principle 1: a file is never renamed

A recording's filename is a random id, assigned once, and it never changes for
any reason. The Kenyang spelling is a field in a row, and that field can be
edited freely.

This is the opposite of my first instinct, which was to rename the audio when a
spelling is corrected. Renaming breaks cached copies and live links, and a
rename that half-fails leaves files nobody can trace back to a word. Editing a
field breaks nothing.

So: correcting a spelling is a one-field edit plus a manifest rebuild. No file
is touched.

## Principle 2: one word, many recordings

A single word will have recordings from several speakers. The design must assume
that from the start, not bolt it on later.

Two tables, not one column:

**words**
- a stable id
- the Kenyang spelling (editable; this is the one that changes)
- the English meaning
- status: whether the word itself is confirmed and in the knowledge base
- when it was added

**recordings**
- a stable id, which is also the filename
- which word it belongs to
- who recorded it: the name they gave, if any
- optional self-declared voice information (see Principle 4)
- status: pending, approved, rejected
- whether this is the primary recording, the one the site plays by default
- when it arrived

Exactly one approved recording per word is marked primary. That is the one the
manifest serves. The others are kept, not discarded: they are the corpus.

Tell me if you disagree with this shape before building it.

## Principle 3: the manifest is generated, never hand-maintained

The public manifest is rebuilt from a query: for every word whose status is
confirmed, take its primary approved recording, and emit the folded spelling
mapped to that recording's address. Nothing is typed by hand.

This means a spelling correction, a change of primary recording, and a takedown
are all the same operation: edit a row, rebuild the manifest.

My own 107 recordings stay exactly as they are, in git, with their existing
manifest. Do not migrate them. The two sources merge in say.js as you proposed.

## Principle 4: speaker information is optional and must be justified

I want to know something about the voices, partly so a learner could hear a word
said by a man or a woman, and partly because a labelled corpus is what a speech
model would eventually need.

But a voice recording plus a name plus personal characteristics is a heavier
collection than this site has made before. So:

- Anything beyond the name is **optional**, and the form works fully without it.
- It is **self-declared**, never inferred from the audio.
- The consent line must say what it is for, in plain words, before they record.
- Do not collect anything we cannot name a use for today.

Propose the smallest useful set of optional fields and tell me why each one
earns its place. I would rather collect two things with a reason than six
without.

## Principle 5: getting approved words into the knowledge base is one action

Today, a word a contributor records is useless until I paste the text into the
knowledge base, rebuild the index and push. That is the bottleneck, and it is
still mine.

I do not want it automated: nothing should write to the knowledge base without
me. But I want the manual part to be one copy and one paste, not a hunt.

Add a button on the Review page that outputs every approved word that is not yet
in the knowledge base, as a block I can paste straight into the verified file in
its existing format. Nothing writes to the knowledge base; it only produces the
text.

## What stays simple in version one

Get the schema above right, but keep the interface small:

- The Teach form takes English, Kenyang, and one recording.
- The Review page plays the pending recording, lets me correct the spelling,
  and has Approve and Reject.
- The first approved recording for a word becomes primary automatically.
- No interface yet for choosing between several recordings of one word, or for
  browsing the corpus. The data supports both; the screens can come later.

## Questions

1. Do you agree with the two-table shape, or is there a simpler one that still
   supports many recordings per word and editable spellings?
2. What is the smallest set of optional speaker fields that earns its place?
3. What happens to the manifest when a word's spelling is corrected after
   learners have already been tapping the old spelling? Nothing should break for
   someone with the page already open.
4. Is there anything in this design that would make a future speech-model corpus
   harder to extract than it needs to be?

Answer these before writing code or SQL.
