const MAX_SIDE = 2000;
const SMALL_ENOUGH = 700_000;

/**
 * Makes a phone photo of many megabytes small before it is sent, so uploading is quick on a
 * slow connection too. When the browser can't, the original goes and the backend shrinks it.
 */
export async function shrinkPhoto(file: File): Promise<Blob> {
  if (file.size < SMALL_ENOUGH) return file;
  try {
    const image = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    const context = canvas.getContext("2d");
    if (!context) return file;
    // JPEG has no see-through parts. Without this they would turn black.
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();
    const small = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.9));
    return small && small.size < file.size ? small : file;
  } catch {
    return file;
  }
}
