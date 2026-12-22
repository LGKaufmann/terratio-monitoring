import { Field } from "../models";

export async function getFields() {
  const fields = await Field.findAll({
    order: [["id", "ASC"]],
  });

  return fields;
}
