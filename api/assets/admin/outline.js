/*
 * The map of the outline of a record area (ADR 0024). The textarea holds the value of the form: the map reads it, and
 * writes in it only when the user changes the outline. The server checks the outline.
 */
import { LngLatBounds, Map as MapLibreMap, NavigationControl, setWorkerUrl } from 'maplibre-gl/dist/maplibre-gl.mjs';
import { TerraDraw, TerraDrawPolygonMode, TerraDrawSelectMode } from 'terra-draw';
import { TerraDrawMapLibreGLAdapter } from 'terra-draw-maplibre-gl-adapter';
import 'maplibre-gl/dist/maplibre-gl.css';
import './outline.css';

// The same map and the same first view as the mobile app (mobile/src/constants/map.ts).
const STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';
const INITIAL_VIEW = { center: [2.5, 46.6], zoom: 4.5 };

// About 10 cm. Terra Draw refuses more than 9 decimals.
const DECIMALS = 6;

// MapLibre looks for its worker next to its own file, but AssetMapper adds a hash to the file names.
setWorkerUrl(import.meta.resolve('maplibre-gl/dist/maplibre-gl-worker.mjs'));

/** The only polygon of a GeoJSON text, which can be a geometry, a feature or a collection. Null when there is none. */
function readPolygon(text) {
    let data;
    try {
        data = JSON.parse(text);
    } catch {
        return null;
    }

    if (data?.type === 'FeatureCollection' && data.features?.length === 1) {
        data = data.features[0];
    }
    if (data?.type === 'Feature') {
        data = data.geometry;
    }
    if (data?.type !== 'Polygon' || !Array.isArray(data.coordinates?.[0])) {
        return null;
    }
    // Without the altitude.
    const toPoint = (position) => (Array.isArray(position) ? position.slice(0, 2) : position);

    return {
        type: 'Polygon',
        coordinates: data.coordinates.map((ring) => (Array.isArray(ring) ? ring.map(toPoint) : ring)),
    };
}

function round(polygon) {
    const factor = 10 ** DECIMALS;

    return {
        ...polygon,
        coordinates: polygon.coordinates.map((ring) =>
            ring.map((position) => position.map((value) => Math.round(value * factor) / factor)),
        ),
    };
}

function start(root) {
    const labels = JSON.parse(root.dataset.labels);
    const textarea = root.querySelector('textarea');
    const editor = root.querySelector('[data-outline-editor]');
    const message = root.querySelector('[data-outline-message]');

    editor.hidden = false;
    let map;
    try {
        map = new MapLibreMap({
            container: root.querySelector('[data-outline-map]'),
            style: STYLE_URL,
            ...INITIAL_VIEW,
            dragRotate: false,
            pitchWithRotate: false,
            locale: {
                'Map.Title': labels.map,
                'NavigationControl.ZoomIn': labels.zoomIn,
                'NavigationControl.ZoomOut': labels.zoomOut,
                'AttributionControl.ToggleAttribution': labels.attribution,
            },
        });
    } catch {
        // No WebGL.
        editor.hidden = true;
        message.textContent = labels.noMap;

        return;
    }
    map.touchZoomRotate.disableRotation();
    map.addControl(new NavigationControl({ showCompass: false }));

    const draw = new TerraDraw({
        adapter: new TerraDrawMapLibreGLAdapter({ map, coordinatePrecision: DECIMALS }),
        modes: [
            new TerraDrawPolygonMode(),
            new TerraDrawSelectMode({
                allowManualDeselection: false,
                // A long press on a touch screen opens the context menu.
                pointerEvents: {
                    leftClick: true,
                    rightClick: true,
                    contextMenu: window.matchMedia('(pointer: coarse)').matches,
                    onDragStart: true,
                    onDrag: true,
                    onDragEnd: true,
                },
                flags: {
                    polygon: {
                        feature: {
                            draggable: false,
                            coordinates: { midpoints: { draggable: true }, draggable: true, deletable: true },
                        },
                    },
                },
            }),
        ],
    });

    // What the map shows, as text, to tell a change of the user from the other events of Terra Draw.
    let shown = '';
    // Terra Draw also sends events for the changes of this script, with the former outline.
    let isLoading = false;
    const currentPolygon = () => draw.getSnapshot().find(({ geometry }) => geometry.type === 'Polygon');

    function edit(id) {
        draw.setMode('select');
        draw.selectFeature(id);
    }

    function clear() {
        isLoading = true;
        shown = '';
        draw.clear();
        draw.setMode('polygon');
        message.textContent = '';
        isLoading = false;
    }

    function showText() {
        clear();
        if (textarea.value.trim() === '') {
            return;
        }

        const polygon = readPolygon(textarea.value);
        if (polygon === null) {
            message.textContent = labels.unreadable;

            return;
        }

        let result;
        try {
            const geometry = round(polygon);
            shown = JSON.stringify(geometry);
            [result] = draw.addFeatures([{ type: 'Feature', geometry, properties: { mode: 'polygon' } }]);
        } catch {
            result = { valid: false };
        }
        if (!result.valid) {
            shown = '';
            message.textContent = labels.unreadable;

            return;
        }

        edit(result.id);
        const bounds = polygon.coordinates[0].reduce((box, point) => box.extend(point), new LngLatBounds());
        map.fitBounds(bounds, { padding: 40, animate: false });
    }

    function writeText() {
        const feature = currentPolygon();
        const text = feature ? JSON.stringify(feature.geometry) : '';
        if (isLoading || draw.getMode() !== 'select' || text === '' || text === shown) {
            return;
        }

        shown = text;
        textarea.value = text;
        message.textContent = '';
    }

    map.once('style.load', () => {
        draw.start();
        draw.on('finish', (id, { action }) => {
            if (action === 'draw') {
                edit(id);
            }
            writeText();
        });
        draw.on('change', writeText);
        showText();

        textarea.addEventListener('input', () => {
            const polygon = readPolygon(textarea.value);
            // The server only accepts the geometry.
            if (polygon !== null && JSON.stringify(polygon) !== JSON.stringify(JSON.parse(textarea.value))) {
                textarea.value = JSON.stringify(polygon);
            }
            showText();
        });
        root.querySelector('[data-outline-redraw]').addEventListener('click', () => {
            textarea.value = '';
            clear();
        });
    });
}

document.querySelectorAll('[data-outline]').forEach(start);
