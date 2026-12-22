# Snowpost

Snowpost is a React gift creator with an interactive Three.js recipient experience. [Open the public creator](https://snowpost-winter-gifts.vercel.app/), [spin Lucky Reels](https://snowpost-winter-gifts.vercel.app/#reels), [play Lucky Claw](https://snowpost-winter-gifts.vercel.app/#claw) or [try the original gift](https://snowpost-winter-gifts.vercel.app/#example). No account is required.

## Make and share a gift

1. Use the header to choose **Winter kitchen**, **Claw machine** or **Lucky reels**. Switching wrappings keeps the current draft and knitted card design. Enter names and a message of up to 140 characters.
2. Choose a **Digital gift**. Add a web link, an existing gift card code with an optional redemption page, a song or playlist link, a video link, or a link to a file. Make sure the recipient has permission to access linked content. Snowpost does not host media. Choose **Personal voucher** to promise something like a skating date, or **Just a note** to send a greeting.
3. Pick a gift box color. The winter kitchen pairs the paper with a coordinating striped bow. Select **Design card** to mix six knit colors with six embroidered illustrations. The live preview shows the names, message and selected design. **Preview card** plays the envelope animation and shows any gift actions. **Preview full gift** opens the kitchen or game.
4. Choose **Wrap & share**. Return to **Design** or **Edit gift** to make changes before sending.

**Send codes privately.** Anyone with the full link or offline file can read and use the code. Snowpost does not issue, validate, track or revoke codes. Use an existing merchant code, never a password or authentication code. The editor omits the code and its redemption address from saved drafts, so re-enter both after reloading. The recipient can copy the code and open the redemption page. Personal vouchers can be saved as PNG images.

- **Copy link** copies a public URL. **Share link** opens the system share sheet on supported devices. Anyone with the full link can read the message. The URL fragment contains the gift data and is decoded in the recipient’s browser. It is not encrypted. There is no public directory of gifts.
- The private editor and downloaded editor generate the same public links. For an older private link, replace the part before `#gift=` with `https://snowpost-winter-gifts.vercel.app/` and keep the rest intact.
- **Download offline gift** saves a single HTML file with the 3D experience, images, fonts and personal card. Open it in a browser with WebGL 2. Following the optional link needs an internet connection.
- Drafts are stored in the editing tab’s session storage when available. Gifts require no database or recipient account in the app. Each link or export captures the gift at the time you create it. Edits do not change previously shared copies. Avoid sensitive information in gifts.

## After opening a gift

Choose **Share gift** under the opened card to copy its Snowpost link or send it with your device’s share sheet where supported. Anyone with the link can open the same gift, including any redeem code. **Wrap a gift** opens a blank Snowpost creator. This works from a received link or an offline file with internet access. Sender previews keep their editing controls.

## Hosting

Every push to `main` on [GitHub](https://github.com/mialiu1996/digital-gift-wrapping) triggers a production deployment for [Snowpost](https://snowpost-winter-gifts.vercel.app/). Vercel runs `npm run build` and serves only `dist/`, as configured in `vercel.json`. Check [Vercel deployments](https://vercel.com/mewomewoliu-3450s-projects/snowpost-winter-gifts/deployments) for build logs and the deployed commit.

The private ChatGPT Site has its own deployment. Keep the public address stable so old gifts continue working. If moving hosts, update `snowpostHome` in `src/gifts.js` and rebuild both editors.

## Run or modify the app

Use Node.js 18 or newer. From the project folder run `npm ci`, then `npm run dev`. Visit http://127.0.0.1:8215/. Rebuild after edits with `npm run build` and refresh the browser. Run `npm test` to check sharing behavior, claw accuracy and the four-play guarantees.

- `src/App.jsx` contains the React editor, gift preview, share controls and recipient route.
- `src/gifts.js` validates names, messages and HTTP or HTTPS destinations, encodes link snapshots, and fills the offline template.
- `src/scene/` contains the Three.js scene. The React component controls it through a same-origin frame. The downloaded gift uses this same scene independently.
- `build.mjs` bundles the 3D page and the React app with esbuild. The result is a self-contained `dist/index.html` ready for static hosting. To export the unpersonalized original, run `node build.mjs --example` and open `dist/example.html`. The hosted route `/#example` also displays the original gift.

## Play Lucky Reels

Pull the lever down, tap the machine, use **Spin**, or press Space or Enter. Match three wrapped gifts in the center row. Gift symbols earned on a spin stay locked while the other drums turn. Each round is free and can end on the first spin. By spin two at least one gift is locked, by spin three at least two are locked, and spin four always delivers all three. The prize appears from the front slot and opens the sender’s card. **Read gift** reopens the card and **Play again** starts a fresh round. Tap the fluffy black cat to hear a meow and see a heart.

The cabinet and illustrated drum strips are built in `src/scene/slotCabinet.js` and `src/scene/reelArt.js`. See `reelRules.js` for the lock and spin rules and `reels.js` for the animation, controls and prize.

## Play Lucky Claw

Aim by tapping or dragging across the prize bed, dragging the joystick, using the arrow keys or holding a direction button. Up moves toward the back row and down moves toward the front. Use the pink cabinet button, **Grab**, Space or Enter to drop the claw. Center the ring on the prize and let the claw settle. An off-center grip or moving grab can slip during the lift. The grip gets more forgiving after unsuccessful plays. After three plays without the gift, including plush catches, the claw lines up automatically and the next grab wins the gift.

Catch a plush toy or go straight for the wrapped gift in the front row. The claw carries it to the prize chute and the personalized card opens with glitter. Dismiss the card to read it again or play another round. **Play again** restocks all the prizes.

Both arcade games share the same 3D cat. It walks past the cabinet, sits at each end and steps aside for prize delivery. Use the cat button by touch or keyboard to pet it. With reduced motion enabled it stays seated. See `src/scene/catModel.js` for the fur and lights and `src/scene/roamingCat.js` for movement and interaction.

The cabinet is built in `src/scene/cabinet.js`, the plush models in `src/scene/plush.js`, and the game and input logic in `src/scene/claw.js`. Original kitchen and claw links (versions 1 and 2) remain supported. Version 3 adds the scene, yarn, illustration, gift type and optional code or voucher. All three scenes also work as standalone HTML gifts.

## Explore the winter kitchen

Before unwrapping, tap the black cat to hear a meow and see its reaction. The cat can also be activated by keyboard. The speaker controls background music and game sounds. Click or tap the gift. Open the fridge, touch the leaves or switch the yellow pendant off. Open the curtains, start the tap, pop the toast, flip the egg or boil the kettle. Try the wall, tiles and floor to change their finishes. Parts of one object, such as a pot and its lid, share an action.

Drag to orbit. Zoom with the wheel, pinch or plus and minus controls. When zoomed in, drag to pan or Shift-drag to rotate. Reset the view with 0. The speaker enables an optional music-box tune and interaction sounds.

Press Enter to open. In the kitchen, use arrow keys to select objects and Enter to interact. Escape folds everything away. The experience honors the browser's reduced-motion preference.

## The little gift on the bar

Click the red present to open the lid and release gold glitter. A red envelope with a heart seal rises from the box. Its flap opens, the knitted card slides out, and the envelope drops away as the card turns toward you. Both games use the same reveal from their prize chutes. See `src/scene/letter.js` for the hinged paper and flight timing. Reduced motion skips the flight. If the sender added a link, clicking the card opens it in a new tab. Use Back to kitchen, tap outside the card or press Escape to return. You can reopen it as often as you like.

Three.js renders the card in a second pass so it stays legible at every camera angle. A native link sits over the printed face for keyboard and touch access. The card and room are available offline. Following the link requires a connection.

## How the fold works

Start at `frame()` in `src/scene/main.js`. A single progress value runs from 0 to 1 over roughly 2.7 seconds. Reversing it folds everything back up. To study a particular moment, set progress to a constant such as 0.55 in that function.

1. In `src/scene/gift.js`, the lid and bow lift as a group. Four panels rotate about their bottom edges with a short stagger. The ribbon loops are generated by sweeping a curved strip along a 3D spline.
2. In `unfold()` in `src/scene/room.js`, two walls turn about the same back corner. For an opening angle θ and wall length L, the floor's diagonal has a horizontal projection of L / cos(θ/2). Its height follows from the fixed diagonal length L√2. The two triangles share this moving tip. At 90 degrees, the floor is flat. The squared easing near the end eases the last bit of the crease down.
3. The `layer()` calls stagger the shelves, furniture, stools and plant. The last number controls the start time, as a fraction of the opening. The wall details extend outward while the furniture grows vertically. These objects are modeled as solid meshes so the camera can look around them.
4. The orthographic camera moves toward the corner bisector. Its zoom fits both the width and height of the available screen.

For a new interaction, create a group with its origin at the hinge or contact point. Register it with `toggle()` for an on/off state or `play()` for a one-time movement. The pointer ray hits a mesh and walks its parent chain to the closest registered action.

## Credits

The folding principle and staged reveal are adapted from [Dksie09/unfold](https://github.com/Dksie09/unfold), especially [fold.ts](https://github.com/Dksie09/unfold/blob/main/lib/fold.ts) and [Book.tsx](https://github.com/Dksie09/unfold/blob/main/components/Book.tsx). The original snow effect, retained in the claw scene, was inspired by [Melike Turgut’s powdered sugar](https://www.meliketurgut.com/). The miniature kitchen is modeled from the supplied reference. The winter scenery is generated artwork. See ART.md for the artwork notes.

Three.js r170 and its RoomEnvironment and RoundedBoxGeometry helpers are included under MIT. Caveat SemiBold and Nunito Sans are included under the SIL Open Font License. The build embeds dependency notices in the generated documents.

The winter scene uses a real recording of Silas, [Meow.ogg by Dan Crosby](https://commons.wikimedia.org/wiki/File:Meow.ogg), included unchanged under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). The recording and credits are also embedded in the offline experience. Browsers without Ogg playback use a synthesized sound.

## Knitted card

Both scenes use the same knitted card. The stockinette fabric and six embroidered patches are embedded in the build. The editor and 3D scene share the same canvas renderer, which dyes the cloth, places a patch and shades each line of lettering. The lettering in `src/scene/knit.js` is generated from each gift in the browser. The stitch shading follows the glyph contours, including names with accents and non-Latin text. The surface doubles as a bump map on the 3D card. The layout switches to a side-by-side design on short landscape screens. Existing gift links use this design automatically. Previously downloaded files retain their original artwork.
