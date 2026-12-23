import createAvifEncoder from "@jsquash/avif/codec/enc/avif_enc.js";
import avifBinary from "@jsquash/avif/codec/enc/avif_enc.wasm?gzip";
import { defaultOptions as avifDefaults } from "@jsquash/avif/meta.js";
import createWebpEncoder from "@jsquash/webp/codec/enc/webp_enc_simd.js";
import webpBinary from "@jsquash/webp/codec/enc/webp_enc_simd.wasm?gzip";
import { defaultOptions as webpDefaults } from "@jsquash/webp/meta.js";

interface Options {
  /** 1–100, where 100 is lossless */
  quality: number;
  maxSizeMB: number;
  maxIterations: number;
}

type Encode = (pixels: ImageData, quality: number) => Uint8Array | null;

export type EncodedType = "image/webp" | "image/avif";

// The plugin has no network access, so the binaries are embedded and unpacked
// here rather than fetched by the codecs' own loaders
const moduleOptions = async (gzippedBase64: string) => {
  const bytes = Uint8Array.from(atob(gzippedBase64), (char) =>
    char.charCodeAt(0)
  );
  const unpacked = new Blob([bytes])
    .stream()
    .pipeThrough(new DecompressionStream("gzip"));

  return {
    noInitialRun: true,
    locateFile: (path: string) => path,
    wasmBinary: await new Response(unpacked).arrayBuffer(),
  };
};

const loaders: Record<EncodedType, () => Promise<Encode>> = {
  "image/webp": async () => {
    const { encode } = await createWebpEncoder(await moduleOptions(webpBinary));
    return ({ data, width, height }, quality) =>
      encode(data, width, height, {
        ...webpDefaults,
        ...(quality === 100 ? { lossless: 1 } : { quality }),
      });
  },
  "image/avif": async () => {
    const { encode } = await createAvifEncoder(await moduleOptions(avifBinary));
    return ({ data, width, height }, quality) =>
      encode(new Uint8Array(data.buffer), width, height, {
        ...avifDefaults,
        quality,
        // Full color resolution, which keeps text and icon edges clean
        subsample: 3,
        lossless: quality === 100,
      });
  },
};

const encoders: Partial<Record<EncodedType, Promise<Encode>>> = {};

const readPixels = async (file: File) => {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;

  // The canvas is sRGB, so the pixels are correct without an embedded profile
  const context = canvas.getContext("2d");
  context.drawImage(bitmap, 0, 0);
  bitmap.close();

  return context.getImageData(0, 0, canvas.width, canvas.height);
};

/**
 * Encode an image as WebP or AVIF without an ICC profile. The browser's own
 * WebP encoder always embeds one, which some devices (e.g. Tizen 4 TVs) render
 * incorrectly, and it can't write AVIF.
 */
const encodeImage = async (
  file: File,
  type: EncodedType,
  options: Options
): Promise<File> => {
  const [encode, pixels] = await Promise.all([
    (encoders[type] ??= loaders[type]()),
    readPixels(file),
  ]);

  const encodeAt = (quality: number) => {
    const result = encode(pixels, quality);
    if (!result) {
      throw new Error(`Encoding ${type} failed`);
    }
    return result;
  };

  // Empty fields mean "no limit" and the default quality and iterations
  const maxBytes = Math.min(
    (options.maxSizeMB || Infinity) * 1024 * 1024,
    file.size
  );
  let quality = options.quality || 100;
  let remaining = options.maxIterations || 10;
  let result = encodeAt(quality);

  while (result.byteLength > maxBytes && remaining-- > 0) {
    quality *= 0.95;
    result = encodeAt(quality);
  }

  return new File([result as BlobPart], file.name, { type });
};

export default encodeImage;
