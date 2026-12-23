/*
 * A map that draws the shapes of a form (ADR 0024). The textarea holds the value of the form: the map reads it, and
 * writes in it only when the user changes a shape. The server checks the shapes.
 */
import { LngLatBounds, Map as MapLibreMap, NavigationControl, setWorkerUrl } from 'maplibre-gl/dist/maplibre-gl.mjs';
import { TerraDraw, TerraDrawSelectMode } from 'terra-draw';
import { TerraDrawMapLibreGLAdapter } from 'terra-draw-maplibre-gl-adapter';
import 'maplibre-gl/dist/maplibre-gl.css';
import './map-editor.css';

// The same map and the same first view as the mobile app (mobile/src/constants/map.ts).
const STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';
const INITIAL_VIEW = { center: [2.5, 46.6], zoom: 4.5 };

// A single point would otherwise be shown at the largest zoom, without anything around it.
const MAX_ZOOM = 15;

// About 10 cm. Terra Draw refuses more than 9 decimals.
const DECIMALS = 6;

// MapLibre looks for its worker next to its own file, but AssetMapper adds a hash to the file names.
setWorkerUrl(import.meta.resolve('maplibre-gl/dist/maplibre-gl-worker.mjs'));

/** The data of a GeoJSON text, null when it isn't JSON. */
export function parse(text) {
    try {
        return JSON.parse(text);
    } catch {
        return null;
    }
}

/** A position without its altitude. */
export function toPoint(position) {
    return Array.isArray(position) ? position.slice(0, 2) : position;
}

/** The geometry of a feature, or of a collection of one feature. Any other data stays as it is. */
export function onlyGeometry(data) {
    const feature = data?.type === 'FeatureCollection' && data.features?.length === 1 ? data.features[0] : data;

    return feature?.type === 'Feature' ? feature.geometry : feature;
}

/** Rounds the positions, at any depth. */
function round(coordinates) {
    const factor = 10 ** DECIMALS;

    return Array.isArray(coordinates) ? coordinates.map(round) : Math.round(coordinates * factor) / factor;
}

/** The positions of a geometry, at any depth. */
function positionsOf(coordinates) {
    return Array.isArray(coordinates[0]) ? coordinates.flatMap(positionsOf) : [coordinates];
}

/**
 * - createMode: gives the mode of Terra Draw that draws a shape
 * - count: the number of shapes
 * - midpoints: whether points can be added to a shape, or removed
 * - draggable: whether a shape moves as a whole
 * - read: gives the geometries of a text, or null when they aren't there
 * - write: gives the text of the geometries
 * - onChange: receives the map and the geometries drawn, each time they change
 */
export function startEditor(root, { createMode, count, midpoints, draggable = false, read, write, onChange = () => {} }) {
    const labels = JSON.parse(root.dataset.labels);
    const textarea = root.querySelector('textarea');
    const tools = root.querySelector('[data-map-editor-tools]');
    const message = root.querySelector('[data-map-editor-message]');

    tools.hidden = false;
    let map;
    try {
        map = new MapLibreMap({
            container: root.querySelector('[data-map-editor-map]'),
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
        tools.hidden = true;
        message.textContent = labels.noMap;

        return;
    }
    map.touchZoomRotate.disableRotation();
    map.addControl(new NavigationControl({ showCompass: false }));

    const mode = createMode();
    const draw = new TerraDraw({
        adapter: new TerraDrawMapLibreGLAdapter({ map, coordinatePrecision: DECIMALS }),
        modes: [
            mode,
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
                    [mode.mode]: {
                        feature: {
                            draggable,
                            coordinates: {
                                ...(midpoints && { midpoints: { draggable: true } }),
                                draggable: true,
                                deletable: midpoints,
                            },
                        },
                    },
                },
            }),
        ],
    });

    // The identifiers of the finished shapes, in the order of the text.
    let ids = [];
    // What the map shows, as text, to tell a change of the user from the other events of Terra Draw.
    let shown = '';
    // Terra Draw also sends events for the changes of this script, with the former shapes.
    let isLoading = false;

    function geometries() {
        return ids.map((id) => draw.getSnapshotFeature(id)?.geometry).filter((geometry) => geometry !== undefined);
    }

    function edit(id) {
        draw.setMode('select');
        draw.selectFeature(id);
    }

    function clear() {
        isLoading = true;
        ids = [];
        shown = '';
        draw.clear();
        draw.setMode(mode.mode);
        message.textContent = '';
        isLoading = false;
        onChange(map, [], labels);
    }

    function showText() {
        clear();
        if (textarea.value.trim() === '') {
            return;
        }

        const shapes = read(textarea.value);
        if (shapes === null) {
            message.textContent = labels.unreadable;

            return;
        }

        let results;
        try {
            const rounded = shapes.map((geometry) => ({ ...geometry, coordinates: round(geometry.coordinates) }));
            shown = write(rounded);
            results = draw.addFeatures(
                rounded.map((geometry) => ({ type: 'Feature', geometry, properties: { mode: mode.mode } })),
            );
        } catch {
            results = [{ valid: false }];
        }
        if (!results.every(({ valid }) => valid)) {
            clear();
            message.textContent = labels.unreadable;

            return;
        }

        ids = results.map(({ id }) => id);
        edit(ids[0]);
        onChange(map, geometries(), labels);
        const bounds = shapes
            .flatMap(({ coordinates }) => positionsOf(coordinates))
            .reduce((box, point) => box.extend(point), new LngLatBounds());
        map.fitBounds(bounds, { padding: 40, maxZoom: MAX_ZOOM, animate: false });
    }

    function writeText() {
        if (isLoading) {
            return;
        }

        const drawn = geometries();
        onChange(map, drawn, labels);
        const text = drawn.length === count ? write(drawn) : '';
        if (draw.getMode() !== 'select' || text === '' || text === shown) {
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
                ids.push(id);
                if (ids.length === count) {
                    edit(id);
                }
            }
            writeText();
        });
        draw.on('change', writeText);
        showText();

        textarea.addEventListener('input', () => {
            const geometries = read(textarea.value);
            // The server only accepts what this script writes.
            if (geometries !== null && write(geometries) !== JSON.stringify(parse(textarea.value))) {
                textarea.value = write(geometries);
            }
            showText();
        });
        root.querySelector('[data-map-editor-redraw]').addEventListener('click', () => {
            textarea.value = '';
            clear();
        });
    });
}
