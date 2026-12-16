// Shrink a photo in the browser before saving it or sending it to the AI.
// Phone photos are often 3–8 MB; the server accepts at most ~4.5 MB per request,
// and the browser can only store ~5 MB per site. 1600px is plenty for reading text.

export async function shrinkImage(file, { maxDim = 1600, quality = 0.82, forceJpeg = false } = {}) {
  const dataUrl = await new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(new Error("Couldn't read that image."));
    r.readAsDataURL(file);
  });
  // GIFs and SVGs: keep as-is (animation / vectors)
  if (!forceJpeg && /image\/(gif|svg)/.test(file.type)) return { dataUrl, base64: dataUrl.split(",")[1], mediaType: file.type };
  let img;
  try {
    img = await new Promise((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = reject; i.src = dataUrl; });
  } catch {
    throw new Error("That image format isn't supported. Try a JPG or PNG (on iPhone, a screenshot of the photo works).");
  }
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  if (!forceJpeg && scale === 1 && file.size < 1.5 * 1024 * 1024) return { dataUrl, base64: dataUrl.split(",")[1], mediaType: file.type || "image/jpeg" };
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const out = canvas.toDataURL("image/jpeg", quality);
  return { dataUrl: out, base64: out.split(",")[1], mediaType: "image/jpeg" };
}
