import { z } from "zod";

export const Worker_message_schema = z.object({
    requestType: z.enum(["HTTP"]),
    headers: z.any(),
    body: z.any(),
    url: z.string()
});

export const Worker_message_reply_schema = z.object({
    data: z.string().optional(),
    error: z.string().optional(),
    status_code: z.string(),
    headers: z.record(z.string(), z.any()).optional()
});