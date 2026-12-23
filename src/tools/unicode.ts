const labels = new Map<number, [string, string]>([
  [0x0000, ["␀", "Null"]],
  [0x0009, ["⇥", "Tab"]],
  [0x000a, ["↵", "Line feed"]],
  [0x000d, ["␍", "Carriage return"]],
  [0x0020, ["␠", "Space"]],
  [0x00a0, ["⍽", "No-break space"]],
  [0x00ad, ["SHY", "Soft hyphen"]],
  [0x034f, ["CGJ", "Combining grapheme joiner"]],
  [0x061c, ["ALM", "Arabic letter mark"]],
  [0x2009, ["THSP", "Thin space"]],
  [0x200a, ["HSP", "Hair space"]],
  [0x200b, ["ZWSP", "Zero-width space"]],
  [0x200c, ["ZWNJ", "Zero-width non-joiner"]],
  [0x200d, ["ZWJ", "Zero-width joiner"]],
  [0x200e, ["LRM", "Left-to-right mark"]],
  [0x200f, ["RLM", "Right-to-left mark"]],
  [0x2028, ["LS", "Line separator"]],
  [0x2029, ["PS", "Paragraph separator"]],
  [0x202a, ["LRE", "Left-to-right embedding"]],
  [0x202b, ["RLE", "Right-to-left embedding"]],
  [0x202c, ["PDF", "Pop directional formatting"]],
  [0x202d, ["LRO", "Left-to-right override"]],
  [0x202e, ["RLO", "Right-to-left override"]],
  [0x202f, ["NNBSP", "Narrow no-break space"]],
  [0x2060, ["WJ", "Word joiner"]],
  [0x2066, ["LRI", "Left-to-right isolate"]],
  [0x2067, ["RLI", "Right-to-left isolate"]],
  [0x2068, ["FSI", "First strong isolate"]],
  [0x2069, ["PDI", "Pop directional isolate"]],
  [0xfe0e, ["VS15", "Text variation selector"]],
  [0xfe0f, ["VS16", "Emoji variation selector"]],
  [0xfeff, ["BOM", "Byte order mark"]],
]);

const invisiblePattern = /[\p{White_Space}\p{Default_Ignorable_Code_Point}\p{Cc}\p{Cf}\p{Cs}]/u;
const markPattern = /\p{M}/u;
const encoder = new TextEncoder();

function hex(value: number, digits: number) {
  return value.toString(16).toUpperCase().padStart(digits, "0");
}

export function inspectUnicode(input: string) {
  const rows = [];
  let byteCount = 0;
  let invisibleCount = 0;

  for (const character of input) {
    const value = character.codePointAt(0)!;
    const invisible = invisiblePattern.test(character);
    const loneSurrogate = value >= 0xd800 && value <= 0xdfff;
    const mark = markPattern.test(character);
    const [symbol, description] = labels.get(value) ?? (
      loneSurrogate ? ["�", "Lone surrogate, encoded as replacement character"] :
      invisible ? ["·", "Invisible character"] :
      mark ? [`◌${character}`, "Combining mark"] :
      [character, ""]
    );
    const bytes = encoder.encode(character);
    byteCount += bytes.length;
    invisibleCount += Number(invisible);
    rows.push({
      position: rows.length + 1,
      symbol,
      description,
      invisible,
      point: "U+" + hex(value, 4),
      bytes: Array.from(bytes, (byte) => hex(byte, 2)).join(" "),
    });
  }

  return { rows, byteCount, invisibleCount };
}
