// Near to far. Each trail follows a visible feature in the 840 × 560 scene.
// Elevations are measured down from the top at x = 240, 300, …, 600.
// The corresponding strips of the cover atlas contain the terrain in front.
export const HABITATS = {
  valley: {
    location: "Bitterroot Valley", light: "#ffb04c",
    trails: [
      { species: ["buck"], heights: [404, 397, 389, 377, 365, 353, 340] },
      { species: ["mule"], heights: [187, 192, 199, 207, 218, 229, 238] },
    ],
  },
  flats: {
    location: "Missouri Breaks", light: "#f0c97e",
    trails: [
      { species: ["pronghorn"], heights: [365, 374, 386, 394, 401, 410, 418] },
      { species: ["coyote"], heights: [299, 293, 287, 280, 273, 266, 257] },
      { species: ["mule"], heights: [193, 186, 176, 169, 164, 159, 155] },
    ],
  },
  marsh: {
    location: "Swan Lake", light: "#96b7ba",
    trails: [
      { species: ["moose"], heights: [411, 413, 418, 422, 428, 432, 439] },
      { species: ["buck"], heights: [264, 263, 261, 262, 265, 264, 263] },
    ],
  },
  pass: {
    location: "Logan Pass", light: "#ecddad",
    trails: [
      { species: ["ram"], heights: [433, 419, 407, 393, 378, 367, 353] },
      { species: ["goat"], heights: [218, 207, 195, 184, 172, 156, 142] },
    ],
  },
  pines: {
    location: "Glacier Pines", light: "#a9b7de",
    trails: [
      { species: ["mule"], heights: [462, 450, 438, 425, 412, 401, 390] },
      { species: ["moose", "wolf"], heights: [176, 185, 195, 205, 214, 225, 235] },
    ],
  },
  aspen: {
    location: "Beartooth Grove", light: "#fbb13e",
    trails: [
      { species: ["bear"], heights: [395, 390, 385, 376, 369, 360, 348] },
      { species: ["mule", "buck"], heights: [263, 252, 239, 223, 210, 196, 183] },
    ],
  },
  prairie: {
    location: "Mission Valley", light: "#ffd488",
    trails: [
      { species: ["bison"], heights: [343, 354, 361, 368, 374, 381, 391] },
      { species: ["coyote"], heights: [272, 264, 252, 243, 235, 229, 225] },
      { species: ["pronghorn"], heights: [145, 153, 159, 166, 176, 184, 187] },
    ],
  },
  summit: {
    location: "Absaroka Range", light: "#f1a3a5",
    trails: [
      { species: ["goat"], heights: [347, 362, 377, 390, 403, 416, 429] },
      { species: ["ram"], heights: [174, 190, 204, 221, 238, 257, 273] },
    ],
  },
  canyon: {
    location: "Makoshika", light: "#fa9a4a",
    trails: [
      { species: ["coyote"], heights: [365, 367, 369, 372, 374, 376, 380] },
      { species: ["mule", "ram"], heights: [207, 211, 216, 220, 224, 230, 236] },
    ],
  },
  timber: {
    location: "Cedar Canyon", light: "#b0ae75",
    trails: [
      { species: ["cougar"], heights: [403, 412, 420, 429, 435, 442, 449] },
      { species: ["mule", "bear"], heights: [207, 216, 226, 236, 244, 257, 271] },
    ],
  },
  river: {
    location: "Gallatin River", light: "#8499c5",
    trails: [
      { species: ["wolf"], heights: [381, 402, 422, 437, 447, 459, 469] },
      { species: ["moose", "buck"], heights: [189, 192, 196, 201, 197, 190, 193] },
    ],
  },
  ridge: {
    location: "Sentinel Ridge", light: "#ff9132",
    trails: [
      { species: ["mule"], heights: [402, 390, 375, 361, 344, 327, 311] },
      { species: ["elk"], heights: [212, 201, 192, 181, 170, 160, 154] },
    ],
  },
};

export const SMALL_HABITATS = {
  orchard: {
    location: "Bitterroot Orchard", light: "#ffbd72",
    trails: [
      { species: ["rabbit"], heights: [395, 386, 377, 368, 359, 349, 338] },
      { species: ["pheasant", "partridge"], heights: [216, 217, 218, 220, 221, 222, 223] },
    ],
  },
  barley: {
    location: "Gallatin Fields", light: "#ffb578",
    trails: [
      { species: ["pheasant"], heights: [341, 350, 358, 368, 376, 387, 400] },
      { species: ["partridge"], heights: [213, 208, 204, 201, 198, 196, 194] },
    ],
  },
  slough: {
    location: "Ninepipe Slough", light: "#ffbc77",
    trails: [
      { species: ["pheasant", "rabbit"], heights: [395, 389, 382, 375, 367, 362, 357] },
      { species: ["duck"], heights: [215, 211, 207, 201, 196, 192, 189] },
    ],
  },
  spruce: {
    location: "Whitefish Pines", light: "#a5b8de",
    trails: [
      { species: ["hare"], heights: [368, 376, 386, 398, 409, 419, 431] },
      { species: ["squirrel"], heights: [205, 208, 211, 215, 219, 221, 223] },
    ],
  },
  hollow: {
    location: "Ross Creek Cedars", light: "#b9d081",
    trails: [
      { species: ["rabbit"], heights: [404, 389, 371, 357, 346, 339, 326] },
      { species: ["squirrel"], heights: [134, 132, 133, 136, 140, 143, 145] },
    ],
  },
  creek: {
    location: "Stillwater Bend", light: "#a1bfcf",
    trails: [
      { species: ["hare"], heights: [411, 401, 393, 385, 376, 368, 360] },
      { species: ["duck"], heights: [211, 209, 207, 205, 202, 199, 196] },
    ],
  },
  sage: {
    location: "Sagebrush Basin", light: "#f7ca8e",
    trails: [
      { species: ["pheasant"], heights: [378, 384, 391, 399, 408, 418, 429] },
      { species: ["rabbit"], heights: [268, 272, 277, 282, 286, 292, 296] },
      { species: ["partridge"], heights: [179, 176, 173, 169, 164, 160, 156] },
    ],
  },
  quaking: {
    location: "Aspen Park", light: "#ffaf55",
    trails: [
      { species: ["squirrel"], heights: [399, 407, 413, 419, 427, 434, 440] },
      { species: ["rabbit"], heights: [308, 314, 319, 325, 330, 337, 346] },
      { species: ["grouse"], heights: [211, 213, 216, 219, 225, 228, 232] },
    ],
  },
};

export function elevation(heights, x) {
  const step = (x - 240) / 60;
  const left = Math.max(0, Math.min(heights.length - 2, Math.floor(step)));
  return heights[left] + (heights[left + 1] - heights[left]) * (step - left);
}
