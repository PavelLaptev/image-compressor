import createEncoder from "@jsquash/webp/codec/enc/webp_enc_simd.js";
import wasmDataUrl from "@jsquash/webp/codec/enc/webp_enc_simd.wasm?url";
import { defaultOptions } from "@jsquash/webp/meta.js";

interface Options {
  /** 1–100, where 100 is lossless */
  quality: number;
  maxSizeMB: number;
  maxIterations: number;
}

let encoder: ReturnType<typeof createEncoder>;

// The plugin has no network access, so the binary is embedded and decoded here
// rather than fetched by the codec's own loader
const getEncoder = () => {
  encoder ??= createEncoder({
    noInitialRun: true,
    locateFile: (path: string) => path,
    wasmBinary: Uint8Array.from(atob(wasmDataUrl.split(",")[1]), (char) =>
      char.charCodeAt(0)
    ).buffer,
  });
  return encoder;
};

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
 * Encode an image as WebP without an ICC profile. The browser's own encoder
 * always embeds one, which some devices (e.g. Tizen 4 TVs) render incorrectly.
 */
const encodeWebp = async (file: File, options: Options): Promise<File> => {
  const [{ encode }, pixels] = await Promise.all([
    getEncoder(),
    readPixels(file),
  ]);

  const encodeAt = (quality: number) => {
    const result = encode(pixels.data, pixels.width, pixels.height, {
      ...defaultOptions,
      ...(quality === 100 ? { lossless: 1 } : { quality }),
    });
    if (!result) {
      throw new Error("WebP encoding failed");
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

  return new File([result as BlobPart], file.name, { type: "image/webp" });
};

export default encodeWebp;
