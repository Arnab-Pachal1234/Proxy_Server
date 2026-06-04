import http from "node:http";

http.createServer((req, res) => {
    res.end("Response from Backend 2");
}).listen(8001, () => {
    console.log("Backend 1 running on 8001");
});