Fonts the grimoire is set in.

- `Dumbledor.ttf`: titles and token names.
- `NewsCycle-Regular.ttf`, `NewsCycle-Bold.ttf`: everything else. News Gothic redrawn, the nearest
  free face to Trade Gothic; SIL Open Font License (`NewsCycle-OFL.txt`), from google/fonts.
- Trade Gothic LT itself is a commercial face and is **not** here. The stylesheet asks first for a
  copy installed on the machine (`local()` in `src/styles/app.css`) and uses News Cycle otherwise.
