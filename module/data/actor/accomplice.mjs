import { ParanoiaSomebodyData, resourceField } from "../index.mjs";

export class ParanoiaAccompliceData extends ParanoiaSomebodyData {
  static defineSchema() {
    const { StringField } = foundry.data.fields;

    const parentFields = super.defineSchema();
    return {
      ...parentFields,
      moxie: resourceField(8, 99),
      mutantPower: new StringField(),
      health: resourceField(4, 4),
    };
  }

  static migrateData(source) {
    // Worlds saved before #79 hold this field as "mutantPowers".
    if (source.mutantPowers && !source.mutantPower) {
      source.mutantPower = source.mutantPowers;
    }
    return super.migrateData(source);
  }
}
