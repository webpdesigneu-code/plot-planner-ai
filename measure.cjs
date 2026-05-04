const turf = require('@turf/turf');
const p1 = turf.point([17.640546, 52.743819]);
const p2 = turf.point([17.640267, 52.745241]);
const distance = turf.distance(p1, p2, {units: 'meters'});
console.log("Plot Length: " + distance + " meters");

const line = turf.lineString([
    [17.640108595452894, 52.74440982630032],
    [17.640435606224493, 52.74379413262372],
    [17.640546461498904, 52.743819542242605],
    [17.640599071555762, 52.74383273275887],
    [17.640820901759273, 52.743923094587295]
]);

const buf = turf.buffer(line, 100, {units: 'meters'});

const ptIn = turf.point([17.640546, 52.743819]);
const ptOut = turf.point([17.640267, 52.745241]);

console.log("Is Bottom Point inside 100m? " + turf.booleanPointInPolygon(ptIn, buf.geometry));
console.log("Is Top Point inside 100m? " + turf.booleanPointInPolygon(ptOut, buf.geometry));

// Measure distance from bottom edge to top edge of buffer
const bbox = turf.bbox(buf);
const heightBuf = turf.distance(turf.point([bbox[0], bbox[1]]), turf.point([bbox[0], bbox[3]]), {units: 'meters'});
console.log("Buffer Bounding Box Height: " + heightBuf + " meters");
