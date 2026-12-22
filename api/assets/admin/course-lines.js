/* The start line and the finish line of a course, on the same map (ADR 0025). */
import { Marker } from 'maplibre-gl/dist/maplibre-gl.mjs';
import { TerraDrawLineStringMode } from 'terra-draw';
import { parse, startEditor, toPoint } from './map-editor.js';

// The names in the text, as in App\Admin\Form\CourseLinesType.
const START = 'Départ';
const FINISH = 'Arrivée';

/** The two lines of a GeoJSON collection, the start line first. Null when they aren't there. */
function read(text) {
    const data = parse(text);
    if (data?.type !== 'FeatureCollection' || data.features?.length !== 2) {
        return null;
    }

    const isReversed = data.features[0]?.properties?.name === FINISH && data.features[1]?.properties?.name === START;
    const lines = (isReversed ? data.features.toReversed() : data.features).map((feature) => feature?.geometry);
    if (!lines.every((line) => line?.type === 'LineString' && line.coordinates?.length === 2)) {
        return null;
    }

    return lines.map(({ coordinates }) => ({ type: 'LineString', coordinates: coordinates.map(toPoint) }));
}

function write(lines) {
    return JSON.stringify({
        type: 'FeatureCollection',
        features: lines.map(({ coordinates }, index) => ({
            type: 'Feature',
            properties: { name: index === 0 ? START : FINISH },
            geometry: { type: 'LineString', coordinates },
        })),
    });
}

/** Writes the name of each line next to its first point. */
function createNames() {
    let markers = [];

    return (map, lines, labels) => {
        markers.forEach((marker) => marker.remove());
        markers = lines.map(({ coordinates }, index) => {
            const element = document.createElement('span');
            element.className = 'map-editor-label';
            element.textContent = index === 0 ? labels.start : labels.finish;

            return new Marker({ element, anchor: 'bottom', offset: [0, -10] }).setLngLat(coordinates[0]).addTo(map);
        });
    };
}

document.querySelectorAll('[data-map-editor="course_lines"]').forEach((root) =>
    startEditor(root, {
        createMode: () => new TerraDrawLineStringMode({ finishOnNthCoordinate: 2 }),
        count: 2,
        midpoints: false,
        read,
        write,
        onChange: createNames(),
    }),
);
