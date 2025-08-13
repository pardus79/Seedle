# Seedle

Seedle is a daily BIP39 word puzzle. Word length changes daily and matches the day’s answer: 6 guesses, color feedback, on-screen keyboard, and deterministic daily selection.

## How it works
- The BIP39 English word list is loaded locally from `bip39-english.txt` (full 2048 words). No checksum enforcement; any list can be swapped in.
- The daily answer is chosen deterministically in a non-sequential order using a seeded permutation so everyone gets the same answer each UTC day.
- The grid length equals the answer’s length (typically 3–8 letters).
- Guesses must be valid BIP39 words of the same length as the day’s answer.
- Feedback:
  - Orange: correct letter in the correct position
  - Yellow: letter exists but in a different position
  - Dark gray: letter does not exist in the answer
- A countdown shows “New puzzle in XXh XXm” until 00:00 UTC.
- Share copies a result grid using 🟧 (correct), 🟨 (present), ⬛ (absent).
- Game state is saved to `localStorage` for the current day.

## Daily selection details
- Epoch: 2021-06-19 (UTC). The day index is the number of UTC days since this date.
- A deterministic permutation of `[0..N-1]` is generated from a fixed seed `seedle-v1-bip39-en`. We precompute and ship this as `permutation.json` (N = 2048).
- The day index maps through the permutation: `index = permutation[dayIndex % N]`.
- Result: non-alphabetical, non-sequential, deterministic per day for all players.

## Files
- `index.html`: Main page and containers for the board and keyboard; help dialog and links
- `style.css`: Styling for the board, tiles, keyboard, and theme
- `script.js`: Game logic, local word list loading, daily selection, countdown, state management, and UI interactions
- `bip39-english.txt`: Local BIP39 English list (2048 words)
- `permutation.json`: Precomputed deterministic permutation for the list
- `words.html` + `words.js`: Directory of words by length; main page links to today’s word length

## UI/Colors
- Correct: Bitcoin orange (#f7931a)
- Present: strong yellow (#c9b458)
- Absent: very dark gray (#161618); unused keys use a lighter gray (#3a3a40) for contrast

## Notes
- Reference list: BIP39 English words — https://github.com/bitcoin/bips/blob/master/bip-0039/english.txt
- Deterministic selection uses a fixed seed and UTC date to avoid spoilers across time zones.
