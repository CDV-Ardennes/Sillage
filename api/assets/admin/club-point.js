/* The point of a club (ADR 0029). */
import { TerraDrawPointMode } from 'terra-draw';
import { onlyGeometry, parse, startEditor, toPoint } from './map-editor.js';

/** The only point of a GeoJSON text, which can be a geometry, a feature or a collection. Null when there is none. */
function read(text) {
    const geometry = onlyGeometry(parse(text));
    if (geometry?.type !== 'Point' || !Array.isArray(geometry.coordinates)) {
        return null;
    }

    return [{ type: 'Point', coordinates: toPoint(geometry.coordinates) }];
}

document.querySelectorAll('[data-map-editor="club_point"]').forEach((root) =>
    startEditor(root, {
        createMode: () => new TerraDrawPointMode(),
        count: 1,
        midpoints: false,
        // A point has no line to change: it moves as a whole.
        draggable: true,
        read,
        write: ([point]) => JSON.stringify(point),
    }),
);
