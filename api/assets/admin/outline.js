/* The outline of a record area: one polygon (ADR 0024). */
import { TerraDrawPolygonMode } from 'terra-draw';
import { parse, startEditor, toPoint } from './map-editor.js';

/** The only polygon of a GeoJSON text, which can be a geometry, a feature or a collection. Null when there is none. */
function read(text) {
    let data = parse(text);
    if (data?.type === 'FeatureCollection' && data.features?.length === 1) {
        data = data.features[0];
    }
    if (data?.type === 'Feature') {
        data = data.geometry;
    }
    if (data?.type !== 'Polygon' || !Array.isArray(data.coordinates?.[0])) {
        return null;
    }

    return [
        {
            type: 'Polygon',
            coordinates: data.coordinates.map((ring) => (Array.isArray(ring) ? ring.map(toPoint) : ring)),
        },
    ];
}

document.querySelectorAll('[data-map-editor="outline"]').forEach((root) =>
    startEditor(root, {
        createMode: () => new TerraDrawPolygonMode(),
        count: 1,
        midpoints: true,
        read,
        write: ([polygon]) => JSON.stringify(polygon),
    }),
);
