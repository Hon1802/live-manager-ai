import type { LiveEndpoint } from "../constant/shopee-livestream";

export type LiveValues = Record<string, string>;
export function id(value: string) {
  if (!/^[1-9]\d{0,18}$/.test(value) || BigInt(value) > 9223372036854775807n)
    throw Error("ID phải là số nguyên dương int64.");
  return value;
}

// Keep integer tokens as decimal text all the way to the wire, including IDs above 2^53.
export function encodeRequest(endpoint: LiveEndpoint, values: LiveValues) {
  const fields: string[] = [];
  for (const [key, type, required] of endpoint.inputs) {
    if (type === "file") continue;
    const value = values[key]?.trim();
    if (!value) {
      if (required) throw Error("Thiếu " + key);
      continue;
    }
    let wire = JSON.stringify(value);
    if (type === "int64") wire = id(value);
    if (type === "int32") {
      const size = key === "page_size";
      if (
        !/^(0|[1-9]\d*)$/.test(value) ||
        Number(value) > (size ? 100 : 2147483647) ||
        (size && value === "0")
      )
        throw Error(size ? "page_size từ 1 đến 100." : "offset phải là số nguyên không âm int32.");
      wire = value;
    }
    if (type === "boolean") {
      if (!["true", "false"].includes(value)) throw Error("Sai giá trị " + key);
      wire = value;
    }
    if (type === "int64[]")
      wire =
        "[" +
        value
          .split(",")
          .map((s) => id(s.trim()))
          .join(",") +
        "]";
    if (type === "object[]") {
      wire =
        "[" +
        value
          .split(/\r?\n/)
          .map((line) => {
            const pair = line.trim().split(/[,\s]+/);
            if (pair.length !== 2) throw Error("Mỗi dòng gồm item_id, shop_id.");
            return '{"item_id":' + id(pair[0]) + ',"shop_id":' + id(pair[1]) + "}";
          })
          .join(",") +
        "]";
    }
    if (
      ["title", "description", "content"].includes(key) &&
      Array.from(value).length > (key === "content" ? 150 : 200)
    )
      throw Error(key + " quá dài.");
    fields.push(JSON.stringify(key) + ":" + wire);
  }
  return "{" + fields.join(",") + "}";
}
