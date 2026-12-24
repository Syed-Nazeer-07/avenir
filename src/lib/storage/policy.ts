// Hosted function request/response bodies must leave room for multipart headers.
export const HOSTED_DOCUMENT_BYTES = 4 * 1024 * 1024;
export const DATABASE_DOCUMENT_QUOTA = 20 * 1024 * 1024;
export const DATABASE_TOTAL_QUOTA = 100 * 1024 * 1024;
export const DATABASE_DOCUMENT_COUNT = 100;
export const DATABASE_TOTAL_COUNT = 5000;
export class DocumentQuotaError extends Error {}
