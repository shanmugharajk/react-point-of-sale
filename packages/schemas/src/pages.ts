import { z } from "zod";

const pageNumber = z.number().int().positive();

// What a paged list in the API accepts.
export const pageSchema = z.object({ page: pageNumber });

// The page number in the address, like ?page=2. A missing or mistyped one opens page 1.
export const pageSearchSchema = z.object({ page: pageNumber.default(1).catch(1) });
