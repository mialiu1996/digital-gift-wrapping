# Winter scenery

Generated with the built-in Imagegen tool. The Three.js models, wrapping print, interaction effects and falling snow are created in code.

## src/scene/forest.jpg

Create a 16:9 landscape full-bleed environment illustration for the background of an interactive Christmas miniature. A soft magical snowy blue hour clearing in a Scandinavian pine forest with gentle snowfall. No main subject. The whole center 54 percent must be very empty and atmospheric. A luminous snowfield of plush, powdery pale ice-blue snow, subtly glittering with a fine tactile granulated texture, extends completely clear across lower 44 percent of frame with very soft rolling mounds at the sides. Deep velvety denim midnight blue at the top fading to a misty dusty lighter blue horizon in the middle. Snow-laden fir trees like soft sculpted miniature models frame the far left and right sides, dark teal-blue boughs draped in thick white snow. Several scattered, very warm honey-gold fairy lights glowing softly in just the edge pines. Behind, many layers of faint smaller soft focus fir tree silhouettes recede into blue mist mostly at the sides. A few subtle snowy pine branches creep into the top corners. Achieve distant magical depth, deliberate shallow depth of field, as if photographed at ground level in a high-end handcrafted stop motion Christmas movie set, dreamy, charming, richly hued, beautifully lit, elegant, tranquil, very soft focus in the distance and sides. Some small soft luminous flecks of snow. Snow in the middle foreground is in focus. Open sky. No decoration or tree near center. No props, no houses, no gifts, no characters, no moon, no text, no lettering or graphics, no tracks, no central object.

## src/scene/pines.jpg

The landscape above was supplied as the reference for this edit.

Create a tall 9:19.5 portrait version of this winter forest background for a phone screen. Preserve the same blue atmosphere, snowy firs framing the far left and right edges, tiny golden lights and empty snow clearing. Recompose for the tall format, keeping the branches and flakes naturally proportioned. Keep a generous empty sky reaching down to 60% of the frame, a snow-covered foreground filling the bottom 40%, a wide empty center, and fir trees mostly cropped at the edges. No central object or shadow, no words.

## src/scene/knit.jpg

Generated with the built-in Imagegen tool from a description of the user's knitted greeting card reference. An overhead macro of a full-bleed crimson stockinette knit with ribbed hems, a raised evergreen yarn tree, small ivory French knots and snowflakes, and a gold star. Leave plain knitting above and below for custom lettering. The names, message and URL are rendered separately at runtime.

## src/scene/patches.webp

A transparent sheet of six wool appliqués created with Imagegen for Snowpost. The first row contains a decorated fir, a pink wishing star with two gold stars, and Santa holding a parcel. The second row contains a red heart, a snowman in a wool hat and scarf, and a blue present with a gold bow. Each patch occupies a 512 × 512 cell. The card renderer isolates the patch, adds a soft contact shadow and layers it over a dyed strip from knit.jpg.

## Moonlit living room and stationery

The current room replaces the original forest scene. Imagegen adapted the supplied Christmas illustration into `src/scene/parlor.jpg` and `src/scene/parlor-tall.jpg`. The two compositions preserve a decorated tree, the moonlit window, and the orange sofa, with a wooden surface for the present. The window snow and candle glows are drawn in `src/scene/parlor.js`. The black cat is drawn in code with layered fur, a moving head and tail, a small spring-mounted star and colored lights, following the supplied cat reference. The meow recording is credited in README.md.

The first wrapping reference inspired the striped ribbon, flared loops and draped tails built in Three.js. The fourth reference was adapted with Imagegen into `src/stationery.webp`, a transparent, blank sheet of deckled paper with a wax heart, stars and a Christmas tree. Nine-slice CSS sizing keeps the paper decorations proportional as the form expands.
