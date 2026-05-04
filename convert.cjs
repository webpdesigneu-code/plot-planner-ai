const proj4 = require('proj4');
proj4.defs("EPSG:2180", "+proj=tmerc +lat_0=0 +lon_0=19 +k=0.9993 +x_0=500000 +y_0=-5300000 +ellps=GRS80 +units=m +no_defs");

function parseAndConvert(wktStr) {
    const coords = wktStr.split(',');
    const latlngs = coords.map(c => {
        const [x, y] = c.trim().split(' ').map(Number);
        const [lng, lat] = proj4("EPSG:2180", "EPSG:4326", [x, y]);
        return [lat, lng];
    });
    return latlngs;
}

const wkt13 = "408219.763346182 543044.319586632,408229.00474163 542951.900925405,408249.778381559 542883.021833861,408257.312446028 542885.705955408,408241.451624735 543044.14819032,408219.763346182 543044.319586632";
const wkt11 = "408241.451624735 543044.14819032,408257.312446028 542885.705955408,408260.890360363 542887.105620064,408276.049565362 542896.870703309,408261.20513869 543044.2935511,408241.451624735 543044.14819032";

console.log("export const PLOT_13 = " + JSON.stringify(parseAndConvert(wkt13)) + ";");
console.log("export const PLOT_11 = " + JSON.stringify(parseAndConvert(wkt11)) + ";");
