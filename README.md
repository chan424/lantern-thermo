# Lantern Thermo

Interactive thermal laboratory for the classroom.

Adjust heater power, choose a material, set its mass, and change the insulation. Watch the temperature rise in real time, compare the measured curve with the ideal (no-loss) prediction, and see how heat capacity and heat loss shape the result.

Everything stays in the browser. Settings and the last run are kept in localStorage. No accounts, no network calls, no API keys.

Open `index.html` in any modern browser.

## What you can do

- Select materials with real specific heats (water, metals, glass, wood)
- Set mass from 20 g to 500 g
- Vary heater power from 0 to 60 W
- Change insulation from none to nearly perfect
- Pause, continue, or reset the experiment
- Read the average heating rate and the ideal rate side by side

The model uses \( Q = mc\Delta T \) for the energy input and a simple Newton’s-law cooling term whose strength falls as insulation improves.

## Files

- `index.html` — page structure
- `styles.css` — layout and theme
- `script.js` — simulation and chart

## License

Public domain / CC0. Use freely in class or at home.
