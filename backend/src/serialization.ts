type SerializeResult =
  | { ok: true; value: string }
  | { ok: false; error: string };

export const serializePayload = (payload: unknown): SerializeResult => {
  try {
    const serialized = JSON.stringify(payload ?? null);
    if (serialized === undefined) {
      return { ok: false, error: "Payload must be valid JSON." };
    }
    return { ok: true, value: serialized };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Invalid JSON payload",
    };
  }
};

export const parseStoredJson = (value: string): unknown => {
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
};

export const formatSettings = <T extends { data: string }>(
  settings: T,
): Omit<T, "data"> & { data: unknown } => ({
  ...settings,
  data: parseStoredJson(settings.data),
});
