<?php

/**
 * Returns the importmap for this application.
 *
 * - "path" is a path inside the asset mapper system. Use the
 *     "debug:asset-map" command to see the full list of paths.
 *
 * - "entrypoint" (JavaScript only) set to true for any module that will
 *     be used as an "entrypoint" (and passed to the importmap() Twig function).
 *
 * The "importmap:require" command can be used to add new entries to this file.
 *
 * @return array<string, array{    // Import name as key, description of the imported file as value
 *     path: string,               // Logical, relative or absolute path to the file
 *     type?: 'js'|'css'|'json',   // Type of the file, defaults to 'js'
 *     entrypoint?: bool,          // Whether the file is an entrypoint, for 'js' only
 * }|array{
 *     version: string,            // Version of the remote package
 *     package_specifier?: string, // Remote "package-name/path" specifier, defaults to the import name
 *     type?: 'js'|'css'|'json',
 *     entrypoint?: bool,
 *     esm?: bool,                 // Whether jsDelivr's ESM build is used, defaults to true
 * }>
 */
return [
    'admin-club-point' => ['path' => './assets/admin/club-point.js', 'entrypoint' => true],
    'admin-course-lines' => ['path' => './assets/admin/course-lines.js', 'entrypoint' => true],
    'admin-outline' => ['path' => './assets/admin/outline.js', 'entrypoint' => true],
    'maplibre-gl/dist/maplibre-gl-worker.mjs' => ['version' => '6.23.1', 'esm' => false],
    'maplibre-gl/dist/maplibre-gl.css' => ['version' => '6.23.1', 'esm' => false, 'type' => 'css'],
    'maplibre-gl/dist/maplibre-gl.mjs' => ['version' => '6.23.1', 'esm' => false],
    'terra-draw' => ['version' => '1.41.0'],
    'terra-draw-maplibre-gl-adapter' => ['version' => '1.5.0'],
];
