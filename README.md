# Simon Says

A small browser-based Simon Says memory game built with plain HTML, CSS, and JavaScript.

![Simon Says screenshot](Preview/PReviewww.png)

## What's in it

- Full sequence replay by default (with a toggle if you only want the newest pad to flash)
- Synthesized pad tones using the Web Audio API (no external audio files) and a mute toggle
- Click controls or keyboard keys `1`–`4`
- High score saved in `localStorage`
- Input lock during sequence playback so fast clicks don't trigger a false game over
- A random fact fetched after each round via [Useless Facts API](https://uselessfacts.jsph.pl/)

## Run locally

```bash
git clone https://github.com/atherr977/Simon-Say-Game.git
cd Simon-Say-Game
```

Open `index.html` in your browser.

## Files

```text
index.html   Markup and controls
Game.css     Layout, tactile button styles, and mobile tweaks
Game.js      Sequence logic, Web Audio tones, keyboard input, and facts fetch
```

## Author

Athar Ashraf — [GitHub](https://github.com/atherr977)
