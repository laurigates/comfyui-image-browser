# Safe View — blur sensitive thumbnails

You are browsing generation output as a grid of thumbnails, on a phone, and
someone else is in the room. Safe View matches a keyword list against each
file's name, the folders above it, its `dc:subject` keywords and — optionally —
its embedded generation prompt, and **blurs the matching thumbnails** and
**blocks out their names**.

**This is discretion, not access control.** The blur is CSS — one devtools
override away from gone — and the blurred bytes are still downloaded and still
sit in the browser cache. It defeats a shoulder, not an adversary. Do not use
it to keep anything from someone who has your keyboard, your browser, or your
disk.

Turn it on and off with the **🙈 / 👁** button in the toolbar, the `b` key, or
the **Safe View** row in the Touch Tools chooser. Configure it under
**Settings → Touch Tools → Safe View**:

| Setting | Default | What it does |
|---|---|---|
| **Safe View** | on | The master switch. With no keywords it does nothing at all, which is why it ships enabled. |
| **Keywords** | `nsfw` | Comma- or space-separated. Case-insensitive. Empty means nothing is filtered. |
| **Remove matches from the listing entirely** | off | Drops matches **server-side** instead of blurring them, so they never reach the browser. |
| **Block out names too** | on | Also blanks the file name, its folder label and its tooltip. |
| **Also match the generation prompt and model** | off | Also matches the prompt and model name embedded in each file. Off by default because it is expensive — see below. |

Two behaviours worth knowing:

- **Keywords match whole words, never fragments.** `nsfw` matches
  `output/nsfw/pic.png` and `my_nsfw_pic.png`, but `ass` does **not** match
  `assets/` and `nsfw` does **not** match `nsfwish.png`. Substring matching
  would quietly blur unrelated work, and you would have no way to tell an
  accident from a deliberate match — both look identical.
- **Hiding is filtered above the listing limit.** A folder of 6000 mostly
  sensitive files still returns a full page of the rest, rather than the
  handful that survived a filter applied to an already-truncated listing.

## Marking a file yourself — 🙈

The name and folder matchers only see what your folders happen to be called. To
mark **one file** regardless of where it lives, tap **🙈** on its card. That
writes your first configured keyword into the file's `dc:subject` — the standard
XMP keyword list digiKam, Lightroom, Bridge, XnView and Windows all read and
write — so:

- the file is matched here **and** in `comfyui-gallery-loader`, which reads the
  same files off the same disk;
- a file you tagged in another photo manager is matched here without doing
  anything;
- the mark travels with the file when you copy or back it up. It is in the file,
  not in a database this pack owns.

Tap again to unmark. The button writes **your first keyword**, not a hidden
constant — with an empty keyword list it is not offered at all, because any
other choice would produce a file that says "marked" and is not blurred.

Like every other write in this pack, it is offered only on the **Input / Output
/ Temp** tabs — never on **browse…**, where writes are refused by design. And a
keyword is still discretion: it changes what this grid blurs, not what any
endpoint will serve.

A matched keyword is compared as **whole words** like every other haystack, so a
file tagged `nsfw art` is matched by the keyword `nsfw`, while one tagged
`assets` is not matched by `ass`.

## Matching the generation prompt

The first three matchers are free: the file name, its folders and its XMP tags
all come with the listing. Matching the **prompt** does not — every file's
embedded metadata has to be parsed, which is why this one is opt-in.

Switching it on changes what you see, in a way worth knowing before you do it:

- The extracted prompt and model name are **cached on the server**, next to the
  shared thumbnail cache, keyed on the file's path, size and modification time.
  Editing a file re-scans it; nothing else does.
- A file whose prompt has **not been scanned yet is blurred**, not shown. An
  unknown reads as sensitive — the safe direction — so on a large library the
  first enable shows a mostly-blurred grid that clears as the scan progresses.
  A **🔍 scanning N** button in the toolbar reports how many are left; tap it to
  pull progress.
- Two things fill the cache: a **background scan** of input/output/temp, started
  the first time the browser asks for this tier (never before — a user who
  leaves it off never pays for it), and a **live hook** on finished generations,
  so anything you render while a tab is open is scanned immediately.
- Only the **verdict** reaches the browser, never the prompt text.
- Folders and files in a container with no metadata reader (`.avi`, `.mpg`)
  simply do not take part in this tier, and are never blurred by it.

Turning it back off stops the matching immediately; the cache is kept.

Tap the **👁** on a blurred card to reveal that one card. Reveals last for the
session and are forgotten when you leave the folder or close the browser.
Opening a file full-size counts as revealing it. A matching file you reach by
swiping in the lightbox stays blurred until you tap its own 👁.

The same filter applies to ComfyUI's own **Media Assets** sidebar cards and its
full-screen asset viewer, following the same setting. Nothing is injected into
ComfyUI's own chrome to advertise it — the controls are all in this pack.

The settings are shared with
[`comfyui-gallery-loader`](https://github.com/laurigates/comfyui-gallery-loader):
both packs register the same preference, so configuring it once covers both,
and because ComfyUI stores settings on the server it follows you between
devices.

## What it does NOT cover

Listed because you should know the shape of the gap before relying on it:

- **Folders are matched by name only.** A blandly-named folder full of
  sensitive files is not caught in folder view. It *is* caught in flat view
  (**≣**), which lists the files themselves and matches their full paths.
- **Delete, rename and move confirmations name the file in plain text**, as do
  the toasts that report them.
- **The ⓘ metadata card shows the full prompt**, unblurred — including for a
  file that was blurred *because* of its prompt.
- **The move-destination picker lists folder names unblurred.**
- **A fresh render appears full-size on the canvas** in a `PreviewImage` node,
  untouched — nothing in this pack can reach it.
