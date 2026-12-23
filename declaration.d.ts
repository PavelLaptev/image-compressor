declare module "*.scss" {
  const content: { [className: string]: string };
  export default content;
}

declare module "*.wasm?url" {
  const dataUrl: string;
  export default dataUrl;
}

declare module "*.png";
declare module "*.gif";
declare module "*.jpg";
declare module "*.jpeg";
declare module "*.webp";
declare module "*.svg";

type PluginFormatTypes = "WEBP" | "PNG" | "JPEG" | "JPG";
