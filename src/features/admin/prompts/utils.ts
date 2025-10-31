export const computeSha256 = async (value: string): Promise<string> => {
  if (!value) return "";

  const encoder = new TextEncoder();
  const data = encoder.encode(value);

  if (typeof globalThis !== "undefined" && globalThis.crypto?.subtle) {
    const hashBuffer = await globalThis.crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(hashBuffer))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
  }

  try {
    const { createHash } = await import("node:crypto");
    return createHash("sha256").update(value, "utf8").digest("hex");
  } catch (error) {
    console.warn("Falling back to empty SHA-256 hash", error);
    return "";
  }
};
