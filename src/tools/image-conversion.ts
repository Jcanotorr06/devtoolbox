export const imageFormats = {
  "image/png": { label: "PNG", extension: "png" },
  "image/jpeg": { label: "JPEG", extension: "jpg" },
  "image/webp": { label: "WebP", extension: "webp" },
} as const;

export type ImageFormat = keyof typeof imageFormats;

export type Dimensions = { width: number; height: number };

export async function decodeImage(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  if (!image.naturalWidth || !image.naturalHeight) throw new Error("The image has no usable dimensions.");
  return image;
}

export async function encodeImage(source: HTMLImageElement, { width, height }: Dimensions, format: ImageFormat, quality: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  try {
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser could not make an image canvas.");

    if (format === "image/jpeg") {
      context.fillStyle = "#fff";
      context.fillRect(0, 0, width, height);
    }
    context.imageSmoothingQuality = "high";
    context.drawImage(source, 0, 0, width, height);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (!blob) reject(new Error("Could not encode the image. Try smaller dimensions."));
        else if (blob.type !== format) reject(new Error(`Your browser cannot export ${imageFormats[format].label}. Choose another format.`));
        else resolve(blob);
      }, format, quality);
    });
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

export function resizeDimensions(width: string, height: string): Dimensions | null {
  const size = { width: Number(width), height: Number(height) };
  if (![size.width, size.height].every((value) => Number.isSafeInteger(value) && value > 0)) return null;
  return size;
}
