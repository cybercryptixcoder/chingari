# Design preview tools

Node scripts that render the `src/design/` generators to PNG sheets (the images in
`docs/design/previews/`). Setup outside the repo:

```
npm i @napi-rs/canvas
# put the Google Fonts TTFs listed in fonts.mjs into tools/design/fonts/ (OFL, from github.com/google/fonts)
node tools/design/sheet1.mjs      # boards; sheet2 hoardings; sheet3 trucks/shutters/walls; sheet4 language;
                                  # sheet5 bus/café; sheet6 cinema; sheet7 UI/taxi; sheet8 stalls/clothing;
                                  # sheet9 glow signs; sheet10 monsoon; elevation.mjs target street
```
Each script takes optional seeds and an output path as arguments.
