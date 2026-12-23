declare module "*.scss" {
  const content: { [className: string]: string };
  export default content;
}

declare module "*.wasm?gzip" {
  const gzippedBase64: string;
  export default gzippedBase64;
}

declare module "*.png";
declare module "*.gif";
declare module "*.jpg";
declare module "*.jpeg";
declare module "*.webp";
declare module "*.svg";

type PluginFormatTypes = "WEBP" | "AVIF" | "PNG" | "JPEG" | "JPG";
