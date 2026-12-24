// Desktop drag-and-drop upload onto the browser (#105).
//
// A FILE DRAG OVER THE DIALOG IS ALWAYS OURS, even where it cannot upload.
// ComfyUI listens for `drop` on `document` and turns a dropped photo into a
// LoadImage node on the canvas behind the browser. It skips an event whose
// default was prevented, but only since frontend v1.43.5; stopping propagation
// covers the older ones. Both happen before any "can we upload here?" question,
// because a refused drop that still reaches the canvas is the same surprise.
// Drops outside the dialog (the canvas beside a docked panel) are untouched.
//
// A drag that started inside the dialog is never an upload: Chromium attaches
// a dragged <img> as a file, so letting go of a thumbnail over the grid would
// re-upload the file it shows.
//
// Every listener is on the dialog, so they go away with it.

interface DropUploadDeps {
  dialog: HTMLElement;
  /** Where a drop would land ("output/sub"), or null when uploading is not possible. */
  destination: () => string | null;
  onFiles: (files: File[]) => void;
  /** Names of dropped folders. They cannot be uploaded, and one fails the whole request. */
  onFolders: (names: string[]) => void;
}

const carriesFiles = (e: DragEvent): boolean => !!e.dataTransfer?.types.includes("Files");

/** Must run synchronously in the drop handler: the item list is emptied after it. */
function splitDrop(dt: DataTransfer): { files: File[]; folders: string[] } {
  const files: File[] = [];
  const folders: string[] = [];
  for (const item of Array.from(dt.items)) {
    if (item.kind !== "file") continue;
    const entry = item.webkitGetAsEntry?.();
    if (entry?.isDirectory) {
      folders.push(entry.name);
      continue;
    }
    const file = item.getAsFile();
    if (file) files.push(file);
  }
  return { files, folders };
}

export function installDropUpload(deps: DropUploadDeps): void {
  const { dialog } = deps;
  const hint = document.createElement("div");
  hint.className = "ib-drop-hint";
  hint.hidden = true;
  dialog.appendChild(hint);

  // The element, not a flag: if a re-render removes it mid-drag its `dragend`
  // never reaches the dialog, and a stuck flag would refuse every later drop.
  let ownDrag: Element | null = null;
  dialog.addEventListener("dragstart", (e) => {
    ownDrag = e.target instanceof Element ? e.target : null;
  });
  dialog.addEventListener("dragend", () => {
    ownDrag = null;
  });

  const claim = (e: DragEvent): string | null => {
    e.preventDefault();
    e.stopPropagation();
    return ownDrag?.isConnected ? null : deps.destination();
  };

  const onOver = (e: DragEvent): void => {
    if (!carriesFiles(e)) return;
    const where = claim(e);
    if (e.dataTransfer) e.dataTransfer.dropEffect = where === null ? "none" : "copy";
    hint.hidden = where === null;
    if (where !== null) hint.textContent = `Drop to upload to ${where}`;
  };
  dialog.addEventListener("dragenter", onOver);
  dialog.addEventListener("dragover", onOver);

  dialog.addEventListener("dragleave", (e) => {
    if (!(e.relatedTarget instanceof Node && dialog.contains(e.relatedTarget))) hint.hidden = true;
  });

  dialog.addEventListener("drop", (e) => {
    hint.hidden = true;
    if (!carriesFiles(e) || !e.dataTransfer) return;
    if (claim(e) === null) return;
    const { files, folders } = splitDrop(e.dataTransfer);
    if (folders.length > 0) deps.onFolders(folders);
    if (files.length > 0) deps.onFiles(files);
  });
}
