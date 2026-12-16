# Nightstand

A quiet ebook reader that works offline. It ships with 24 public-domain classics and opens your own EPUB, PDF and text files, which stay on your device.

## Install on an iPad or iPhone

1. Open the site in Safari while online.
2. Tap Share, then **Add to Home Screen**.
3. Open Nightstand from the home screen once while still online, so it can finish saving itself.

After that it opens without a connection. The read-aloud voice downloads the first time you tap Listen (about 75 MB), and then works offline too.

## Credits

- Book texts and most cover images: Project Gutenberg. The books are in the public domain in the United States; copyright terms differ by country.
- Voice: Piper `en_US-ljspeech-medium` (MIT), trained on the public-domain LJ Speech dataset; run with ONNX Runtime Web (MIT) and phonemizer.js (Apache-2.0).
- File reading: JSZip (MIT) and PDF.js (Apache-2.0).
