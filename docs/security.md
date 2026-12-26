# Security

ComfyUI ships no authentication, so this pack is written against the attacker
that has *not* reached the port: a web page in your browser that has not. The
full threat model is at the top of `image_browser.py`; the four gates are:

**Writes need a same-origin JSON request.** Every POST endpoint requires
`Content-Type: application/json` and refuses a request the browser reports as
cross-site. Without the first, a page on any origin could reach these handlers
with a plain `<form>`: aiohttp's server-side `request.json()` never inspects
`Content-Type`, and a form post is a CORS-*simple* request that needs no
preflight. Requiring JSON is what takes that away. There is deliberately no CSRF
token — per Fetch, `Origin` is sent on every non-GET request, so a token buys no
additional browser defence while breaking any cached copy of the frontend
bundle.

**Reading anything outside Input/Output/Temp is OFF by default.** Four
endpoints can reach an absolute host path — `GET /image_browser/file`,
`/thumb?path=`, `/metadata?path=` and `/list?type=path` — and all four answer
403 before touching the disk, so none of them is even an existence oracle,
unless you switch on **Settings → Touch Tools → Image Browser → "Allow
absolute-path file reads"**. The setting is read from your own ComfyUI settings
server-side and cannot be flipped by a request parameter or a header.

**Even with it on, the reach stops at ComfyUI's own directories**: `base_path`,
input/output/temp/user, and every folder ComfyUI registers, including the
entries of `extra_model_paths.yaml`. A path anywhere else answers 403 before
anything on disk is touched. The setting alone cannot be the boundary, because
ComfyUI's own `POST /settings/{id}` lets any caller who can reach the port
switch it on. To browse another folder, list it in `extra_model_paths.yaml` or
symlink it inside the ComfyUI tree, then restart. Both need access to the
server's filesystem.

With the setting **off**, the `browse…` tab does not work at all: it reports the
refusal, naming the setting, instead of half-listing. With it **on**, anyone
who can reach this port (ComfyUI has no login) can enumerate any directory
inside that reach with names, sizes, image dimensions and timestamps; fetch a
decoded 512px thumbnail of any image in it; read the embedded generation
metadata of any image or supported video; and stream any whitelisted media
file's raw bytes. A downscale is a read — a photo, a screenshot and a scanned document all
survive one legibly — so treat the switch as "let this server serve my media
library and model folders", not as a preview convenience.

**Writes are sandboxed and doubly contained.** Management actions are
intentionally **disabled in the arbitrary-path (`browse…`) tab** — that mode is
browse-only. The backend rejects writes outside the Input/Output/Temp roots, so
an arbitrary path can never be mutated by URL crafting, and each target is
checked both lexically (no `..`) and after `realpath`. The realpath check is
anchored on the **root**, not on the folder you navigated into, so a symlink
anywhere in the path — the filename *or* any subfolder above it — cannot land a
write outside Input/Output/Temp. A symlinked root itself (`output` →
`/mnt/otherdisk/output`) stays fully writable.

The cost of that anchor is a symlinked *subfolder* (`output/renders` →
`/mnt/nas/renders`), which stops being writable. If you run that layout, a
second switch — **Settings → Touch Tools → Image Browser → "Allow writes
through symlinked subfolders"**, off by default — hands it back. It widens the
subfolder only: a symlinked *filename* is still refused with it on. The refusal
names the setting rather than just saying no. See the security posture in
`docs/blueprint/adrs/0002-*`.

**Destructive work is bounded.** Batch delete/move are capped at 200 items, and
a recursive folder delete is refused above 10 000 entries — counted with an
early exit per directory, so a deep tree cannot stall the server before the cap
can refuse it. The bound is on depth only: `os.walk` builds one directory's
whole entry list before yielding it, so a single directory holding millions of
files is still read in full.
