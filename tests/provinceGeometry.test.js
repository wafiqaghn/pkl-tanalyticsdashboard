import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { normalizeProvinceGeometry } from "../dashboard/src/lib/provinceGeometry.js";

test("all 38 province geometries normalize without mutating source or losing rings", () => {
	const source = JSON.parse(
		readFileSync(
			new URL(
				"../dashboard/src/assets/maps/indonesia-38-provinces.geojson",
				import.meta.url,
			),
			"utf8",
		),
	);
	const original = JSON.stringify(source);
	function freeze(value) {
		if (value && typeof value === "object") {
			Object.values(value).forEach(freeze);
			Object.freeze(value);
		}
	}
	freeze(source);
	const normalized = normalizeProvinceGeometry(source);
	assert.equal(normalized.features.length, 38);
	assert.equal(JSON.stringify(source), original);
	assert.deepEqual(normalizeProvinceGeometry(normalized), source);
	assert.deepEqual(normalizeProvinceGeometry(source), normalized);
	assert.equal(
		new Set(
			normalized.features.map(
				({ properties }) => `${properties.KODE_PROV}-${properties.PROVINSI}`,
			),
		).size,
		38,
	);
});
