// Bag contents are reconciled every frame, even while the hero is stationary.
// Refresh the preview only when its item or world palette changes.
const headings = new WeakMap();

export function itemHeading(heading, renderer, title, item, kind) {
  const restored = renderer.itemColors();
  const previous = headings.get(heading);
  if (previous && previous.kind === kind && previous.title === title && previous.restored === restored) return;
  headings.set(heading, { kind, title, restored });
  heading.textContent = title;
  if (!item) return;
  const art = document.createElement('canvas');
  art.setAttribute('aria-hidden', 'true');
  renderer.paintIcon(art, item.icon, kind);
  heading.prepend(art);
}
