# Abilix SK201 WebSerial Blockly

A Blockly and Python editor for the Abilix SK201, with robot downloads over Web Serial.

## Development

```sh
npm install
npm start
```

Use `npm run start:https` when accessing the editor remotely. Robot downloads require
a secure context (HTTPS or localhost) in desktop Chrome or Edge.

```sh
npm run build
npm test
```

Production files are written to `dist/`.

## GitHub Pages

In the repository's **Settings > Pages**, select **GitHub Actions** as the build
and deployment source. Push to `main` to run `.github/workflows/pages.yml`, or run
it manually from the Actions tab. The workflow installs dependencies with
`npm ci`, runs tests, builds the app, and deploys `dist/` to Pages.

No personal access token or committed build files are needed. The published site
uses HTTPS, so Web Serial works in supported desktop browsers.

## Source layout

- `index.js` initializes Blockly and connects the editor, file controls, and robot.
- `editor.js` manages Python editing, local saving, and editor modes.
- `layout.js` handles resizing the blocks and preview panes.
- `project-files.js` opens and saves `.sk201` projects and Python files.
- `program.js` generates and prepares Python with the robot's `main()` entry point.
- `blocks/`, `generators/`, and `toolbox.js` define the Blockly programming tools.
- `serialization.js` persists the blocks workspace in browser storage.
- `robot-serial.js` manages port selection and transfer feedback.
- `download.js` implements the SK201 serial upload protocol.

Blocks projects include both workspaces and the program name. Python files contain
only the Python program. The blocks and Python editors remain independent.

## Line-following blocks

Keep each block definition and its Python generator together in
`src/blocks/line-following/`. Each file exports its definition and a `forBlock` map:

```js
export const forBlock = Object.create(null);

forBlock[BLOCK_TYPE] = function (block, generator) {
  // Read fields and return the robot's Python command, ending with a newline.
};
```

Import the definition and generator map in `src/blocks/line-following.js`, and add
them as a `{block, forBlock}` entry in `blockModules`. The collection builds the
toolbox entries, Blockly definitions, and generator map from those entries.
`src/index.js` registers the collected generators with the Python generator.

`initialize.js` currently contains a placeholder block definition. Its generator
map is ready for `forBlock[INITIALIZE]` once the robot's initialization command is
available.
