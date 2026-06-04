import { Command } from "commander";
import { parseYamlToJson, validateConfig } from "./config.js";
import os from "node:os"
import  {createServer ,CreateServerConfig} from "./server.js"

async function main() {
    const program = new Command();

    program.option("--config <path>");

    program.parse();

    const opts = program.opts();

    if (opts.config) {
        const parsed = await parseYamlToJson(opts.config);
        const validated = await validateConfig(parsed);
        
        let server = new CreateServerConfig(validated.server.listen, validated.server.worker ??  os.cpus().length ,validated )
        await createServer(server)

    }

}

main();