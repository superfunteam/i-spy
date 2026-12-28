# My Spies artwork

Created with built-in ImageGen and transparent backgrounds. The client serves compressed WebP copies.

## public/art/logo.webp

A single isolated high-end arcade party video game TITLE LOGO on transparent background. Horizontal wide image format. The only text is exactly "MY SPIES" in one line, all caps, clear space between the two words. Huge playful chunky custom irregular comic block letters, friendly rounded corners, dynamic slight upward slant and individual playful rotations. The word MY is bright hot watermelon red-pink, SPIES is pearly warm white with pale lavender bottom bevel. Very thick solid near-black deep indigo-purple outline around all of the letters and gorgeous 3D chunky deep violet extruded sides below, like a premium polished mobile game logotype. Beautiful shiny bevels. Behind the top of the S and P, centered above the words, a single pair of large glossy cartoon white oval googly eyes with big curious dark pupils glancing to the right set inside a shiny black spy domino eye mask. The masked eyes are peeking out over the text, just eyes and the black mask, no face or head. A couple small tapered ink action lines near the eyes. The eyes, mask and text form one unified silhouette. Crisp 3D cartoon vector finish. Fit logo to frame, transparent margin so nothing crops. No badge, no backplate, no other shape behind it, no extra decorations, no stars, no extra text, no other characters, no background.

## public/spies/0.webp through public/spies/11.webp

A wide landscape transparent game asset sheet, aspect ratio 4:3. Exactly TWELVE separate original custom cartoon animal secret agent emoji avatar heads arranged precisely as a regular grid of FOUR columns by THREE rows. Each avatar centered in its own equal square cell, same size. Leave CLEAR transparent space between icons for cropping, each head fills 78% of its cell, nothing touches the edges. NO TEXT, no borders, no badge, no background, no shadows outside the head silhouette, no neck or body. Art direction: expensive casual party video game, premium 3D emoji heads with rounded plump glossy vinyl, rich form shadows, warm top light, delicious saturated colors and clear silhouettes. Amusing confident facial expressions, strikingly different colors and clear readable details at small sizes. All front view, each spy has a unique disguise. 
Top row LEFT to RIGHT: 1 orange fox in classic black spy sunglasses, 2 funny green frog with a gold monocle, 3 purple tabby cat wearing a black burglar eye mask, 4 silly white duck in brown detective deerstalker hat.
Middle row LEFT to RIGHT: 5 cute aqua blue shark with big grin and black eyepatch, 6 yellow smiley in fake black glasses with bushy eyebrows and mustache, 7 red panda in dark navy knit beanie with earpiece, 8 hot pink octopus face with black angular sunglasses.
Bottom row LEFT to RIGHT: 9 happy brown bear face in black fedora, 10 silver blue round robot spy head with smiling cyan LED eyes and red antenna, 11 mischievous black and white raccoon with scarlet ninja headband, 12 bright yellow lemon face in a black spy mask with one green leaf on top. 
Keep all TWELVE heads FULLY INSIDE the image, consistent spacing perfectly aligned in their cells centered, glossy highly polished cartoon game icons with no grids or decorations.

## public/art/1.webp, 3.webp and 7.webp

Transparent game sprite sheet, SQUARE format, exactly 9 separate isolated 3D emoji objects in a precise 3 columns by 3 rows invisible grid of equal square cells. Each object floats in the exact center of its cell with transparent gutters so all are individually crop-able. Premium quirky party-game art direction. High production value smooth shiny soft vinyl 3D, round plump, super saturated vivid, strong form shadows and beautiful studio rim lights from upper left, crisp iconic shapes, joyful, not baby. NO frames, no outlines, no ground shadows, no type, no background. 
ROW ONE: at left a big round golden yellow sunglasses emoji with blue-black shiny shades and a huge toothy wide grin facing slightly right; center a glossy red pair of cherries with green leaf and stem; right a funny white chicken head emoji with red comb and bright orange open beak with slightly startled googly eyes facing slightly left.
ROW TWO: at left a tilted pink frosted donut with colorful sprinkles; center a big golden yellow face emoji with one raised eyebrow and a skeptical mouth looking at camera; right a purple horned devil emoji face with mischievous black eyebrows and sneaky smile.
ROW THREE: at left a glossy bright green classic cartoon alien head with big shiny black almond eyes and little smile; center a plump glossy red and white rocket with blue window on a diagonal; right a cheeky yellow emoji face winking one eye, one wide open white eye, sticking bright pink tongue out.
Consistent scale filling 82 percent of each cell and similar lighting. Keep all nine fully visible with no overlap.

The sprites are ordered left to right, top to bottom. Only the cherries, doughnut and rocket are used from the last sheet. See public/credits.txt for the music and in-game artwork.

## Popcorn Panic

ImageGen drew the eight transparent sheets and three empty park backgrounds. The [scene plan](src/park/plan.txt) lists every sprite in sheet order with its size and role. The park uses the Beach party sheet as a style reference. Cutouts are in public/park/A1.webp through H24.webp. The [plate painter](scripts/park-plates.js) adds original track geometry, beams, lights and pennants before exporting comet.webp, rush.webp and serpent.webp. The same curves guide passenger placement and orientation.

## The Great Goose Chase

OpenAI ImageGen produced nine transparent sheets of 24 cutouts using the Beach party sheet as the style reference. The [auditorium plan](src/school/plan.txt) lists the cast from A1 through I24 in reading order. Seated students include their theater chairs. Performers, teachers, props and the trophy-snatching goose all have independent silhouettes.

The three painted stage sets are in public/school/{castle,cosmos,reef}.webp. The [plate builder](scripts/school-plates.js) adds the fixed stage apron, footlights and tiled auditorium floor. The [auditorium renderer](src/school/ground.js) draws the marquee, shadows, steps and aisles to match the server's seating chart.

## Farts in the Mall

Nine ImageGen sheets supply 204 original cutouts. The first eight sheets have six columns by four rows. The kiosk sheet has four columns by three rows. See the [mall plan](src/mall/plan.txt) for the individual characters and props. The same Beach party sheet used for the other scenes supplied the style reference.

ImageGen painted twelve hand-lettered storefronts on two sheets, plus three skylights and a fountain arcade on one sheet. [Mall plates](scripts/mall-plates.js) joins those paintings with continuous tiled galleries and a balcony. The [mall renderer](src/mall/ground.js) adds the reversible escalator, restroom sign, shadows and comic lettering. The artwork is served from public/mall/.
