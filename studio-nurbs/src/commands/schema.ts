/**
 * Sous-ensemble de JSON Schema utilisé pour décrire les paramètres des commandes.
 * Le même schéma sert (1) à valider toute entrée — Claude, rejeu, fichier —
 * et (2) de `input_schema` aux outils exposés à Claude.
 */
export type Schema =
  | { type: "number"; description?: string; minimum?: number; maximum?: number }
  | { type: "integer"; description?: string; minimum?: number; maximum?: number }
  | { type: "string"; description?: string; enum?: readonly string[]; minLength?: number }
  | { type: "boolean"; description?: string }
  | { type: "array"; description?: string; items: Schema; minItems?: number; maxItems?: number }
  | {
      type: "object";
      description?: string;
      properties: Readonly<Record<string, Schema>>;
      required: readonly string[];
      additionalProperties: false;
    };

export type Result<T> = { ok: true; value: T } | { ok: false; errors: string[] };

/** Valide une valeur inconnue contre un schéma. Messages d'erreur en français. */
export function validate<T>(schema: Schema, value: unknown): Result<T> {
  const errors: string[] = [];
  check(schema, value, "$", errors);
  return errors.length === 0 ? { ok: true, value: value as T } : { ok: false, errors };
}

function check(schema: Schema, value: unknown, path: string, errors: string[]): void {
  switch (schema.type) {
    case "number":
    case "integer": {
      if (typeof value !== "number" || !Number.isFinite(value)) {
        errors.push(`${path} : nombre attendu`);
        return;
      }
      if (schema.type === "integer" && !Number.isInteger(value)) errors.push(`${path} : entier attendu`);
      if (schema.minimum !== undefined && value < schema.minimum) errors.push(`${path} : minimum ${schema.minimum}`);
      if (schema.maximum !== undefined && value > schema.maximum) errors.push(`${path} : maximum ${schema.maximum}`);
      return;
    }
    case "string": {
      if (typeof value !== "string") {
        errors.push(`${path} : texte attendu`);
        return;
      }
      if (schema.enum && !schema.enum.includes(value)) errors.push(`${path} : valeur parmi ${schema.enum.join(", ")}`);
      if (schema.minLength !== undefined && value.length < schema.minLength) errors.push(`${path} : texte trop court`);
      return;
    }
    case "boolean":
      if (typeof value !== "boolean") errors.push(`${path} : booléen attendu`);
      return;
    case "array": {
      if (!Array.isArray(value)) {
        errors.push(`${path} : liste attendue`);
        return;
      }
      if (schema.minItems !== undefined && value.length < schema.minItems) {
        errors.push(`${path} : au moins ${schema.minItems} éléments`);
      }
      if (schema.maxItems !== undefined && value.length > schema.maxItems) {
        errors.push(`${path} : au plus ${schema.maxItems} éléments`);
      }
      value.forEach((item, i) => check(schema.items, item, `${path}[${i}]`, errors));
      return;
    }
    case "object": {
      if (typeof value !== "object" || value === null || Array.isArray(value)) {
        errors.push(`${path} : objet attendu`);
        return;
      }
      const record = value as Record<string, unknown>;
      for (const key of schema.required) {
        if (!(key in record)) errors.push(`${path}.${key} : obligatoire`);
      }
      for (const [key, v] of Object.entries(record)) {
        const sub = schema.properties[key];
        if (!sub) {
          errors.push(`${path}.${key} : paramètre inconnu`);
          continue;
        }
        check(sub, v, `${path}.${key}`, errors);
      }
      return;
    }
  }
}

// Petits constructeurs pour écrire le catalogue lisiblement.
export const num = (description: string, extra: { minimum?: number; maximum?: number } = {}): Schema => ({
  type: "number",
  description,
  ...extra,
});
export const int = (description: string, extra: { minimum?: number; maximum?: number } = {}): Schema => ({
  type: "integer",
  description,
  ...extra,
});
export const str = (description: string, values?: readonly string[]): Schema =>
  values ? { type: "string", description, enum: values } : { type: "string", description, minLength: 1 };
export const bool = (description: string): Schema => ({ type: "boolean", description });
export const list = (description: string, items: Schema, minItems?: number, maxItems?: number): Schema => ({
  type: "array",
  description,
  items,
  ...(minItems === undefined ? {} : { minItems }),
  ...(maxItems === undefined ? {} : { maxItems }),
});
export const obj = (
  properties: Record<string, Schema>,
  required: readonly string[],
  description?: string,
): Schema & { type: "object" } => ({
  type: "object",
  ...(description === undefined ? {} : { description }),
  properties,
  required,
  additionalProperties: false,
});
/** Point ou vecteur 3D en millimètres [x, y, z]. */
export const vec3 = (description: string): Schema => list(description, num("mm"), 3, 3);
export const ref = (description: string): Schema => str(`${description} (identifiant d'entité, ex. « courbe-3 »)`);
