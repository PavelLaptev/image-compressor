# Image Compressor

![Plugin preview](preview.webp)

Compress your images.

You can choose the iterations level, quality, maximum file size and the format `WEBP`, `AVIF`, `JPEG`, `JPG` or `PNG`.

👉 [Install the plugin](https://www.figma.com/community/plugin/1127372261563355491)

Enjoy!

---

### Support

If you like what I do, you can support me by donating.

[![Donate](https://img.shields.io/badge/donate-now-green.svg?style=flat-square)](https://www.paypal.me/PavelLaptev)

---

### Links and refs

- [Github page](https://github.com/PavelLaptev/image-compressor)
- [Figma plugin](https://www.figma.com/community/plugin/1127372261563355491)
- [Browser Image Compression](https://github.com/Donaldcwl/browser-image-compression#readme)
- [jSquash](https://github.com/jamsinclair/jSquash) (WebP and AVIF encoders)

---

Any question please leave in the Issues or send me directly at [pawellaptew@gmail.com](mailto:pawellaptew@gmail.com)

---

### Changelog

#### 1.1.0

- Updated all dependencies

#### 1.2.0

- Reformat code, fixed client storage bug

#### 1.3.0

- Added scales `0.5x`, `0.75x`, `1.5x`, `2.5x`

#### 1.5.0

- Added `AVIF` export
- `WEBP` files no longer contain an ICC color profile, which could cause wrong colors on some older TVs
- Zip files are now named `image-compressor-<date>.zip`
- Updated all dependencies

#### 1.5.1

- If an image can't be exported, the rest are still saved and the plugin tells you how many failed
- Changing only the iterations setting now affects the export
- The scale suffix checkbox now shows its saved setting when the plugin reopens
