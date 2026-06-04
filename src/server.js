import cluster from "node:cluster";
import http from "node:http";
import https from "node:https"; // CHANGED
import {
    Worker_message_schema,
    Worker_message_reply_schema
} from "./server-schema.js";

export class CreateServerConfig {
    constructor(port, worker_count = 4, config) {
        this.port = port;
        this.worker_count = worker_count;
        this.config = config;
    }
}

export async function createServer(config) {

    const WORKER_POOL = [];

    if (cluster.isPrimary) {

        console.log("Master process up ✅");

        for (let i = 0; i < config.worker_count; i++) {

            const w = cluster.fork({
                CONFIG: JSON.stringify(config.config)
            });

            WORKER_POOL.push(w);

            console.log(`Worker ${i + 1} spawned`);
        }

        console.log("WORKER POOL IS :- ", WORKER_POOL);

        const server = http.createServer((req, res) => {

            const index = Math.floor(
                Math.random() * WORKER_POOL.length
            );

            console.log("The index value is :- ", index);

            const worker = WORKER_POOL.at(index);

            if (!worker) {
                throw new Error("No Worker found");
            }

            const payload = {
                requestType: "HTTP",
                headers: req.headers,
                body: null,
                url: `${req.url}`
            };

            // CHANGED
            worker.once("message", async (workerreply) => {

                const reply =
                    await Worker_message_reply_schema.parseAsync(
                        JSON.parse(workerreply)
                    );

                if (reply.status_code !== "200") {

                    res.writeHead(Number(reply.status_code));
                    res.end(reply.error);
                    return;

                }

                res.writeHead(Number(reply.status_code));
                res.end(reply.data);

            });

            worker.send(JSON.stringify(payload));

        });

        server.listen(config.port, () => {

            console.log(
                `A reverse Proxy Server created on port number ${config.port} 🚀`
            );

        });

        cluster.on("exit", (worker) => {

            console.log(
                `Worker ${worker.process.pid} died, restarting...`
            );

            cluster.fork({
                CONFIG: JSON.stringify(config.config)
            });

        });

    }
    else {

        console.log(`Worker ${process.pid} running`);

        process.on("message", async (message) => {

            const config = JSON.parse(process.env.CONFIG);

            const messageValidator =
                await Worker_message_schema.parseAsync(
                    JSON.parse(message)
                );

            const requestURL = messageValidator.url;

            const rule =
                config.server.rules.find(
                    e => e.path === requestURL
                );

            if (!rule) {

                const reply = {
                    data: "",
                    error: "rule not found",
                    status_code: "404"
                };

                process.send?.(
                    JSON.stringify(reply)
                );

                return;
            }

            const upstreamId = rule.upstreams[0];

            const upstream =
                config.server.upstreams.find(
                    e => e.id === upstreamId
                );

            if (!upstream) {

                const reply = {
                    data: "",
                    error: "Internal Server Error",
                    status_code: "500"
                };

                process.send?.(
                    JSON.stringify(reply)
                );

                return;
            }

            // ============================
            // CHANGED SECTION STARTS HERE
            // ============================

            const targetURL = new URL(upstream.url);

            const client =
                targetURL.protocol === "https:"
                    ? https
                    : http;

            const proxyreq = client.request(
                {
                    hostname: targetURL.hostname,
                    port: targetURL.port || undefined,
                    path: targetURL.pathname + targetURL.search,
                    method: "GET"
                },
                (proxyRes) => {

                    let body = "";

                    proxyRes.on("data", (chunk) => {
                        body += chunk;
                    });

                    proxyRes.on("end", () => {

                        const reply = {
                            data: body,
                            status_code: "200"
                        };

                        process.send?.(
                            JSON.stringify(reply)
                        );

                    });

                }
            );

            proxyreq.on("error", (err) => {

                const reply = {
                    data: "",
                    error: err.message,
                    status_code: "500"
                };

                process.send?.(
                    JSON.stringify(reply)
                );

            });

            proxyreq.end();

            // ============================
            // CHANGED SECTION ENDS HERE
            // ============================

        });

    }

}