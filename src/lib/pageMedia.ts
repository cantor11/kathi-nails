const connection = (navigator as Navigator & {
  connection?: { saveData?: boolean };
}).connection;

export const saveData = connection?.saveData === true;

// Share the request directly. WebKit can fetch a preloaded GLB a second time.
let handModel: Promise<ArrayBuffer> | undefined;

export function loadHandModel() {
  handModel ??= fetch('/models/hand-right.glb').then(response => {
    if (!response.ok) throw new Error(`Hand model HTTP ${response.status}`);
    return response.arrayBuffer();
  }).catch(error => {
    handModel = undefined;
    throw error;
  });
  return handModel;
}

export async function prepareCover() {
  // Only decode the visible cover. Keep the gallery's native lazy loading intact.
  const cover = document.querySelectorAll<HTMLImageElement>('#inicio img');
  const images = Array.from(cover).filter((image) =>
    image.fetchPriority === 'high' || (!saveData && image.getClientRects().length > 0),
  );
  await Promise.allSettled([
    document.fonts.ready,
    ...images.map((image) => {
      image.loading = 'eager';
      return image.decode();
    }),
  ]);
}
