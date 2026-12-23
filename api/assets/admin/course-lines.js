/* The lines of a course, on the same map: the start line, the intermediate lines, then the finish line (ADR 0025). */
import { Marker } from 'maplibre-gl/dist/maplibre-gl.mjs';
import { TerraDrawLineStringMode } from 'terra-draw';
import { parse, startEditor, toPoint } from './map-editor.js';

// The names in the text, as in App\Admin\Form\CourseLinesType.
const START = 'Départ';
const FINISH = 'Arrivée';

// As in App\Validator\CourseLines, with the start line and the finish line.
const MAX_LINES = 12;

/** The lines of a GeoJSON collection, in its order. Null when they aren't there. */
function read(text) {
    const data = parse(text);
    if (data?.type !== 'FeatureCollection' || !Array.isArray(data.features)) {
        return null;
    }

    const lines = data.features.map((feature) => feature?.geometry);
    const isCountRight = lines.length >= 2 && lines.length <= MAX_LINES;
    if (!isCountRight || !lines.every((line) => line?.type === 'LineString' && line.coordinates?.length === 2)) {
        return null;
    }

    return lines.map(({ coordinates }) => ({ type: 'LineString', coordinates: coordinates.map(toPoint) }));
}

/** The intermediate lines have a number. The finish line comes last, once it is drawn. */
function nameOf(index, count, { start, finish }) {
    if (index === 0) {
        return start;
    }

    return index === count - 1 ? finish : String(index);
}

function write(lines) {
    return JSON.stringify({
        type: 'FeatureCollection',
        features: lines.map(({ coordinates }, index) => ({
            type: 'Feature',
            properties: { name: nameOf(index, lines.length, { start: START, finish: FINISH }) },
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
            element.textContent = nameOf(index, lines.length, labels);

            return new Marker({ element, anchor: 'bottom', offset: [0, -10] }).setLngLat(coordinates[0]).addTo(map);
        });
    };
}

document.querySelectorAll('[data-map-editor="course_lines"]').forEach((root) =>
    startEditor(root, {
        createMode: () => new TerraDrawLineStringMode({ finishOnNthCoordinate: 2 }),
        count: 2,
        maxCount: MAX_LINES,
        midpoints: false,
        read,
        write,
        onChange: createNames(),
    }),
);
