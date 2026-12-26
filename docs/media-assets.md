# Media Assets sidebar and lightbox

## Star ratings on ComfyUI's own Media Assets sidebar

Ratings are stored in each image's **XMP** (or a sidecar), so they are a
property of the file rather than of this pack. That makes them worth showing
where you actually look at a fresh generation — ComfyUI's stock **Media
Assets** sidebar — and not only inside the browser.

Enabled by default; switch it off under **Settings → Image Browser → Sidebar**.

ComfyUI exposes no extension point for media-asset cards (`ComfyExtension` has
hooks for commands, menus, settings, sidebar *tabs* and canvas/node context
menus — nothing per card, and `MediaAssetCard.vue` has no slot), so this is a
deliberate, contained DOM injection. It is written to fail soft: if a frontend
update changes the card markup, the stars simply stop appearing — they never
throw, and never intercept the card's own clicks. The setting is the kill
switch if a future version misbehaves.

Note that the sidebar's own list is cleared whenever ComfyUI restarts. The
ratings are not — they are on disk, so anything you star there is still starred
in the Image Browser afterwards.

## Rate and delete in the asset lightbox

A thumbnail is not enough to judge a fresh generation, so the same two verdict
actions are available full-screen: open an asset with **Inspect asset** from the
Media Assets sidebar and a bar appears at the bottom of the viewer with a
**0–5 star row** and a **🗑 delete** button. With the lightbox's own ←/→
navigation, that is a complete cull pass over a batch — rate the keepers, bin
the duds, arrow to the next — without going back to the grid.

- **Delete asks first**, then **advances to the next item** (it closes instead
  when there is nothing left to advance to). While the confirm is up, ← / → /
  Esc do nothing, so you cannot navigate to a different file between the
  question and the answer.
- **Ratings are shared with everything else** — the stars here, the sidebar
  card underneath, and the Image Browser all read and write the same XMP.
  The lightbox re-reads on every navigation, so it never shows you a stale one.
- **The sidebar's list is not ours to refresh.** A file you delete stays in the
  list until the sidebar reloads; arrow back onto it and the bar says *Deleted*
  rather than offering stars on a file that is gone.
- **Images only, for now.** VHS-format videos get no bar, because the URL the
  stock viewer builds for them is wrong: `AssetsSidebarTab.vue` hard-codes
  `subfolder: ''` when it maps an asset to a result item and overrides only the
  image URL, so a video in a subfolder is requested from the wrong path. (That
  is an upstream bug in its own right — the stock viewer shows a blank player
  for those files; measured HTTP 204.) Addressing off that URL would rate and
  delete the wrong file, so this pack declines to guess. Video ratings still
  work in the Image Browser itself.

Enabled by default; switch it off under **Settings → Image Browser → Sidebar**.
Like the card stars, this is a contained DOM injection (`MediaLightbox.vue`
takes props and emits an index — it has no slot and no extension hook) written
to fail soft: if a frontend update changes the viewer, the bar stops appearing
rather than breaking it. Navigation is driven through the viewer's own keyboard
contract rather than by clicking its buttons, whose labels and icons move
between versions.
