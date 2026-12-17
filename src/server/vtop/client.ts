import axios, { AxiosInstance } from "axios";
import https from "https";

// VTOP Chennai. Its certificate chain is incomplete, so verification is relaxed as upstream does.
const agent = new https.Agent({ rejectUnauthorized: false, keepAlive: true });

const ChennaiClient: AxiosInstance = axios.create({
    baseURL: "https://vtopcc.vit.ac.in",
    headers: {
        "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
    },
    httpsAgent: agent,
    withCredentials: true,
    // Keep each VTOP call well under the serverless time limit.
    timeout: 20000,
});

export default function VTOPClient(): AxiosInstance {
    return ChennaiClient;
}
