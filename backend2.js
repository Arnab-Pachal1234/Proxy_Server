import http from "node:http";

http.createServer((req, res) => {
    res.end("Response from Backend 1");
}).listen(8002, () => {
    console.log("Backend 2 running on 8002");
});