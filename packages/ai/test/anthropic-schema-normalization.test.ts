/**
 * Tests for normalizeSchemaForAnthropic — converts patternProperties to
 * additionalProperties so Anthropic-compatible models (Anthropic native,
 * MiniMax, MiniMax-CN) correctly understand Record<string, unknown> parameters.
 */
import { describe, expect, it } from "vitest";
import { normalizeSchemaForAnthropic } from "../src/api/anthropic-messages.ts";

describe("normalizeSchemaForAnthropic", () => {
	it("transforms patternProperties to additionalProperties for Record<string, unknown> object params", () => {
		// Type.Record(Type.String(), Type.Unknown()) generates this shape
		const schema = {
			type: "object",
			patternProperties: { "^.*$": {} },
		};

		const result = normalizeSchemaForAnthropic(schema);

		expect(result).toEqual({
			type: "object",
			additionalProperties: true,
		});
	});

	it("preserves patternProperties when explicit properties also exist", () => {
		// Schema with both named properties AND patternProperties — keep both
		const schema = {
			type: "object",
			properties: {
				name: { type: "string" },
			},
			patternProperties: { "^extra_.*$": { type: "number" } },
		};

		const result = normalizeSchemaForAnthropic(schema);

		expect(result).toEqual({
			type: "object",
			properties: {
				name: { type: "string" },
			},
			patternProperties: { "^extra_.*$": { type: "number" } },
		});
	});

	it("leaves non-object schemas unchanged", () => {
		expect(normalizeSchemaForAnthropic({ type: "string" })).toEqual({ type: "string" });
		expect(normalizeSchemaForAnthropic({ type: "number" })).toEqual({ type: "number" });
	});

	it("passes through null and primitives", () => {
		expect(normalizeSchemaForAnthropic(null)).toBe(null);
		expect(normalizeSchemaForAnthropic("string")).toBe("string");
		expect(normalizeSchemaForAnthropic(42)).toBe(42);
	});

	it("recursively normalizes nested object schemas", () => {
		const schema = {
			type: "object",
			properties: {
				inner: {
					type: "object",
					patternProperties: { "^.*$": {} },
				},
			},
		};

		const result = normalizeSchemaForAnthropic(schema);

		expect(result).toEqual({
			type: "object",
			properties: {
				inner: {
					type: "object",
					additionalProperties: true,
				},
			},
		});
	});

	it("recursively normalizes items in array schemas", () => {
		const schema = {
			type: "array",
			items: {
				type: "object",
				patternProperties: { "^.*$": {} },
			},
		};

		const result = normalizeSchemaForAnthropic(schema);

		expect(result).toEqual({
			type: "array",
			items: {
				type: "object",
				additionalProperties: true,
			},
		});
	});

	it("handles the real-world edit_note metadata parameter schema", () => {
		// Simulates what TypeBox generates for:
		// Type.Object({ slug: Type.String(), metadata: Type.Optional(Type.Record(Type.String(), Type.Unknown())) })
		const schema = {
			type: "object",
			required: ["slug"],
			properties: {
				slug: { type: "string" },
				metadata: {
					type: "object",
					patternProperties: { "^.*$": {} },
				},
			},
		};

		const result = normalizeSchemaForAnthropic(schema);

		expect(result).toEqual({
			type: "object",
			required: ["slug"],
			properties: {
				slug: { type: "string" },
				metadata: {
					type: "object",
					additionalProperties: true,
				},
			},
		});
	});

	it("keeps boolean additionalProperties unchanged", () => {
		const schema = {
			type: "object",
			additionalProperties: false,
		};

		const result = normalizeSchemaForAnthropic(schema);

		expect(result).toEqual({
			type: "object",
			additionalProperties: false,
		});
	});

	it("recursively normalizes additionalProperties when it's a schema object", () => {
		const schema = {
			type: "object",
			additionalProperties: {
				type: "object",
				patternProperties: { "^.*$": {} },
			},
		};

		const result = normalizeSchemaForAnthropic(schema);

		expect(result).toEqual({
			type: "object",
			additionalProperties: {
				type: "object",
				additionalProperties: true,
			},
		});
	});

	it("deeply nested: properties > items > patternProperties", () => {
		const schema = {
			type: "object",
			properties: {
				tags: {
					type: "array",
					items: {
						type: "object",
						patternProperties: { "^.*$": {} },
					},
				},
			},
		};

		const result = normalizeSchemaForAnthropic(schema);

		expect(result).toEqual({
			type: "object",
			properties: {
				tags: {
					type: "array",
					items: {
						type: "object",
						additionalProperties: true,
					},
				},
			},
		});
	});
});
