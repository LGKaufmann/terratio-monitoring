import { z } from "zod";

const numericInput = z.union([
  z.number(),
  z.string().trim().min(1).transform(Number),
]);

const fieldId = numericInput.pipe(z.number().int().positive());

const count = numericInput.pipe(z.number().int().min(0).max(50));

export const createMonitoringRecordSchema = z.object({
  id: z.uuid(),
  fieldId: fieldId,
  pest: z.enum(["Chinche", "Isoca", "Trips", "Arañuela", "Pulgón"]),
  count: count,
  observation: z.string().optional(),
  createdAt: z.iso.datetime(),
});

export type CreateMonitoringRecordInput = z.infer<
  typeof createMonitoringRecordSchema
>;
