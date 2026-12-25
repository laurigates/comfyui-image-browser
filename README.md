# comfyui-image-browser

Full-canvas file explorer for browsing and managing images across ComfyUI's input, output, temp and arbitrary paths — thumbnails plus delete, rename and move.

> Part of a family of mobile-first ComfyUI usability packs
> ([gallery-loader](https://github.com/laurigates/comfyui-gallery-loader),
> [sampler-info](https://github.com/laurigates/comfyui-sampler-info)):
> touch-friendly HTML modals launched from the toolbar/command palette
> that replace clunky native LiteGraph dialogs, additive and self-contained.

![full-canvas image browser: Input/Output/Temp tabs, thumbnail grid, per-card open/rename/move/delete](docs/browser.png)

*The full-canvas browser, opened from the top-bar button — thumbnails of the
Output folder with per-card manage actions.*

## Install

```sh
cd <ComfyUI>/custom_nodes
git clone https://github.com/laurigates/comfyui-image-browser
cd comfyui-image-browser
bun install
bun run build      # emit web/dist/ (served by ComfyUI)
```

Restart ComfyUI; hard-refresh the browser tab (Ctrl+Shift+R / Cmd+Shift+R).

## What it does

Opens from the shared **Touch Tools** button in the ComfyUI top bar — one
button for the whole pack family, listing **Image Browser** first. It is also a
command in the palette and an **Extensions → Touch Tools → Image Browser** menu
entry, and with no other Touch Tools pack installed the button opens this one
directly. You get a **full-viewport** file explorer that stands in for the
canvas while open — a touch-first card grid of thumbnails you can browse and
manage without leaving ComfyUI.

- **Browse** the **Input / Output / Temp** folders as tabs, plus a **browse…**
  tab for absolute paths inside ComfyUI's directories (`models/`,
  `custom_nodes/`, folders in `extra_model_paths.yaml`) — that tab is **off
  until you switch it on**, see [Security](docs/security.md).
  Breadcrumbs, folder descend, sort (newest / oldest / name / size /
  resolution), and fuzzy filename filter.
- **Filter by media type** — a segmented **All / 🖼 Images / 🎬 Videos** control
  narrows the grid to one kind. It filters on the server, so in a big output
  folder "Videos" shows the newest clips rather than only the clips that happen
  to fall inside the listing limit. The choice is remembered.
- **Resize the grid** — a segmented **⊞ / ▦ / ☰** control next to the media
  filter. **⊞** puts four columns on a phone with the thumbnail alone, which is
  what makes selecting a lot of files at once practical; **▦** is the default
  card; **☰** is a one-per-row details list — thumbnail on the left, name,
  dimensions, rating and actions beside it. Remembered **per device**, because a
  phone and a desktop want different column counts from the same install.
- **Readable file names.** Output names share a long prefix (`hhmmss_sampler_
  scheduler_seed_…`) and differ at the *end*, so an ordinary end-ellipsis hides
  the only part that identifies the file. The card holds the tail back from the
  ellipsis and truncates the middle instead, so you see the time and the
  descriptor rather than twenty identical prefixes. The whole name is on the
  **⋯** sheet, and searching shows names unshaped so you can see what matched.
- **Thumbnails** for images (WebP previews) and videos (poster frames), lazily
  loaded as you scroll.
- **Lightbox** — tap a card (or `Enter`/`o`) to view it full-size without
  leaving the browser. Swipe or ←/→ steps through the grid in its current sort
  and filter, and the bar at the bottom rates (★) and deletes (🗑) the file
  on screen. ↗ opens the original in a new tab instead. ⓘ (or `i`) shows the
  file's generation metadata (prompt, model, seed, sampler…) beside the image,
  each field with its own Copy; it opens by default on a wide screen and the
  choice is remembered per device. A Safe View match you step onto keeps its
  metadata hidden until you reveal it.
- **Side panel** — on a desktop-width screen, **⇥** in the header docks the
  browser to the right edge so the workflow stays visible and usable beside it.
  Drag its left edge to resize; the width and the docked state are remembered per
  device. Keys go to whichever side you last clicked, so Esc on the canvas does not
  close the browser. Loading a workflow keeps the docked panel open. **⤢** returns
  to full screen.
- **⤓ Load workflow** (`w`) — reopen the graph embedded in a file, on any tab
  (including `browse…`, once absolute-path reads are switched on). ComfyUI
  writes the workflow into every image *and video*
  it saves, so this turns the browser into a durable way back into a past
  generation — unlike the stock sidebar, whose list is cleared on every ComfyUI
  restart. Files re-encoded elsewhere (a phone gallery, a chat app) lose that
  metadata, and the button says so rather than failing silently.
- **ⓘ Metadata** (`i`) — the prompt, model, seed, steps, CFG, sampler and
  scheduler read back out of the file, each copyable, with the full raw
  metadata behind a disclosure.

  Both work on **videos** as well as images: MP4/MOV/M4V and WebM/MKV are read
  natively, including clips written by `WanVideoWrapper` and other custom
  savers whose metadata layout ComfyUI's own loader does not understand.
  (`.avi`/`.mpg` carry no ComfyUI metadata, so they show neither button rather
  than one that fails on tap.)
- **Manage** files in the sandboxed roots (Input / Output / Temp):
  - **🗑 Delete** — with a confirm step.
  - **✎ Rename** — in place (extension preserved).
  - **⇄ Move** — into another root or subfolder via a destination picker.
  - **⬆︎ Upload** — toolbar button; pick images or videos (on a phone, from the
    camera roll) and they land in the folder you are looking at. On a desktop
    you can also drop files onto the browser. An existing
    name is refused, never overwritten; unsupported types (e.g. `.heic`) are
    named in the error while the rest still land.
- **📌 Pin** folders *and* individual files. A pinned folder becomes a one-tap
  chip in the toolbar and a shortcut row in the move picker; pinned files
  collect on their own **📌 pinned** tab, where each card behaves exactly like
  any other (thumbnail, stars, ⓘ/⤓, rename/move/delete, multi-select) and is
  labelled with its full address, because pins span roots.

  The pin list lives **on the server**, in `<user_dir>/comfy-pins.json` — not in
  the browser. Two consequences worth knowing:

  - It follows you between **devices** and is shared with
    [`comfyui-gallery-loader`](https://github.com/laurigates/comfyui-gallery-loader):
    pin six renders on your phone, they are there on the desktop, and in the
    other pack's picker. A phone and a desktop are two browsers against one
    ComfyUI, which browser-local storage cannot bridge — that is the whole
    reason the list moved.
  - It is therefore **per-install, not per-user**. Anyone else using that
    ComfyUI sees and can change the same list. There are no accounts here.

  Nothing watches the disk, so a pinned file deleted from elsewhere shows as a
  dimmed card until you unpin it or hit **🧹 Prune missing**. Up to 200 pins;
  past that an add is refused out loud rather than silently dropped. Any pins
  you had before this version are migrated automatically on first open.

## Documentation

| Page | Covers |
|---|---|
| [Safe View — blur sensitive thumbnails](docs/safe-view.md) | Blurring sensitive thumbnails, marking files, matching prompts, and the limits |
| [Media Assets sidebar and lightbox](docs/media-assets.md) | Star ratings and delete on ComfyUI's own asset views |
| [Security](docs/security.md) | The four gates on reads, writes and destructive actions |

## Compatibility

- ComfyUI: modern Vue frontend (`comfyui-frontend-package >= 1.40`) for the
  `registerExtension` action-bar/command launcher API.
- Frontend changes take effect after `bun run build` + a browser hard-refresh —
  no ComfyUI restart.

## License

MIT — see `LICENSE`.
