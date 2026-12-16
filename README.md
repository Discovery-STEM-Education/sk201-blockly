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

## Abilix blocks

Place commands inside Main or a function. The Python generator adds one
`import robot` when the program uses robot blocks. Numeric sockets accept
calculations, variables and sensor readings in place of their default values.

- **Line Following** includes **Initialise**. Use its cog to select five separate
  sensors. Leave the checkbox clear for one integrated sensor.
  The **Turn to line** cog selects center (15), left (1), right (5) or a custom
  input. These codes still need confirmation on the robot.
  Setup converts motor power percentages to factors, so −100% generates −1.
- **Advanced** groups the three Drive commands for continuous, timed and
  encoder-based movement. Use **Initialise** to configure the left and right motors.
- **Motors** controls individual motors and pairs by speed, time or encoder
  count. Ports A through D generate numbers 1 through 4.
- **Sensors** returns numeric readings, including individual channels of an
  integrated grayscale sensor.
- **Controller** includes display, sound, LEDs, digital output, keys, waits,
  timers and EEPROM access.

The method names follow the supplied Python signatures, including the spelling
`get_instant_incoder`. The simulator and the undocumented condition variants
`WER_AdvancedWay_S`, `WER_AdvancedWay_CS`, `WER_SetMotor_S` and
`WER_SetMotor_CS` are omitted. Standard math operations use Blockly's Math category.

### Adding a robot block

Use `robotBlock` from `src/blocks/robot-call.js` for simple calls. Its arguments
are the colour, Python method name, Blockly label, inputs in Python argument
order and optional output type. It creates the definition, toolbox defaults and
generator together. Add entries to the appropriate group in `src/blocks/robot.js`
or to `src/blocks/line-following/drive.js`. Custom blocks with additional state
or conversions are registered in `src/blocks/line-following.js`.
