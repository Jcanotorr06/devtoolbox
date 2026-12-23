export const characterSets = [
  { label: "Lowercase", chars: "abcdefghijklmnopqrstuvwxyz" },
  { label: "Uppercase", chars: "ABCDEFGHIJKLMNOPQRSTUVWXYZ" },
  { label: "Numbers", chars: "0123456789" },
  { label: "Symbols", chars: "!@#$%^&*()_+-=[]{}:;,.?~" },
] as const;

function integerInRange(value: string, label: string, max: number) {
  const number = Number(value);
  if (
    !/^\d+$/.test(value) ||
    !Number.isInteger(number) ||
    number < 1 ||
    number > max
  ) {
    throw new Error(`${label} must be a whole number from 1 to ${max}.`);
  }
  return number;
}

export function generateUuids(count: string) {
  if (!crypto.randomUUID)
    throw new Error("UUID generation requires HTTPS or localhost.");
  return Array.from({ length: integerInRange(count, "Count", 1000) }, () =>
    crypto.randomUUID(),
  ).join("\n");
}

export function generateStrings(options: {
  length: string;
  count: string;
  chars: string;
  separator: string;
}) {
  const length = integerInRange(options.length, "Length", 1024);
  const count = integerInRange(options.count, "Count", 1000);
  if (length * count > 200_000)
    throw new Error("Generate up to 200,000 characters at a time.");
  if (!options.chars || options.chars.length > 256)
    throw new Error("Use a character set with 1 to 256 characters.");

  const alphabetLength = options.chars.length;
  const ceiling = 256 - (256 % alphabetLength);
  const buffer = new Uint8Array(4096);
  let offset = buffer.length;

  return Array.from({ length: count }, () => {
    let value = "";
    while (value.length < length) {
      if (offset === buffer.length) {
        crypto.getRandomValues(buffer);
        offset = 0;
      }
      const random = buffer[offset++]!;
      if (random < ceiling) value += options.chars[random % alphabetLength];
    }
    return value;
  }).join(options.separator);
}
