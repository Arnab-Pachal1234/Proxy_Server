import fs from "fs/promises";
import { parse } from "yaml";
import { rootSchema } from "./configschema.js";

export async function parseYamlToJson(filepath) {
    const fileContent = await fs.readFile(filepath, "utf8");
    return parse(fileContent);
}

export async function validateConfig(config) {
    return await rootSchema.parseAsync(config);
}