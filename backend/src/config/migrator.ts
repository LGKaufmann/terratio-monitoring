import { Umzug, SequelizeStorage } from "umzug";
import { sequelize } from "./database";
import * as fieldsMigration from "../migrations/001-create-fields";
import * as monitoringMigration from "../migrations/002-create-monitoring-records";

const migrator = new Umzug({
  migrations: [
    {
      name: "001-create-fields",
      up: fieldsMigration.up,
      down: fieldsMigration.down,
    },
    {
      name: "002-create-monitoring-records",
      up: monitoringMigration.up,
      down: monitoringMigration.down,
    },
  ],
  context: sequelize.getQueryInterface(),
  storage: new SequelizeStorage({ sequelize }),
  logger: console,
});

export default migrator;
