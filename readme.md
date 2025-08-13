# Seedle

A daily BIP39 English word puzzle. The puzzle length matches the day’s word (3–8 letters). Deterministic and non‑sequential: everyone gets the same word each UTC day.

## Features
- Full BIP39 English list (2048 words) loaded locally from `bip39-english.txt`
- Deterministic daily answer via precomputed `permutation.json`
- Grid auto-sizes to the answer length
- Guesses restricted to BIP39 words of the same length
- Countdown: “New puzzle in XXh XXm” (UTC)
- Share results to clipboard
- Words directory page by length: `words.html?len=N`

## Get the code
- Clone: `git clone https://github.com/pardus79/seedle.git && cd seedle`
- Or download ZIP from GitHub and extract, then open a terminal in the project directory

## Run locally (Node.js recommended)
```bash
# From the project directory
npx --yes http-server -p 5173 -c-1 .
# Open http://localhost:5173
```

## Alternative: Python 3
```bash
# From the project directory
python3 -m http.server 5173    # macOS/Linux
# or
py -m http.server 5173         # Windows
# Open http://localhost:5173
```

## Project structure
- `index.html` – game UI
- `style.css` – theme and layout
- `script.js` – game logic (daily selection, input, persistence)
- `bip39-english.txt` – BIP39 English word list (2048 words)
- `permutation.json` – precomputed permutation for deterministic non‑sequential days
- `words.html`, `words.js` – list BIP39 words by length
- `claude.md` – project log/notes

## Colors (keyboard/tiles)
- Orange (#f7931a): correct letter, correct spot
- Yellow (#c9b458): letter exists, wrong spot
- Dark gray (#161618): letter not in word

## Word lists
- You can use other official BIP39 word lists (e.g., French, Italian). For best results, use lists with the same size (2048 words) so the included `permutation.json` remains valid.

## Reference
- BIP39 English word list: https://github.com/bitcoin/bips/blob/master/bip-0039/english.txt

## License
This is free and unencumbered software released into the public domain.

Anyone is free to copy, modify, publish, use, compile, sell, or distribute this software, either in source code form or as a compiled binary, for any purpose, commercial or non-commercial, and by any means.

In jurisdictions that recognize copyright laws, the author or authors of this software dedicate any and all copyright interest in the software to the public domain. We make this dedication for the benefit of the public at large and to the detriment of our heirs and successors. We intend this dedication to be an overt act of relinquishment in perpetuity of all present and future rights to this software under copyright law.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

For more information, please refer to <https://unlicense.org/>
