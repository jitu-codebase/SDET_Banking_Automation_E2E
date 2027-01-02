import { faker } from "@faker-js/faker";
import { randomUUID } from "node:crypto";

export class DynamicDataHelper {
  static generateRandomEmailId(): string {
    return `automation-${randomUUID()}@gmail.com`;
  }

  static generateRandomFirstName(): string {
    return faker.person.firstName();
  }

  static generateRandomLastName(): string {
    return faker.person.lastName();
  }

  static generateRandomDOB(): string {
    const dob = faker.date
      .birthdate({
        mode: "age",
        min: 18,
        max: 80,
      })
      .toISOString()
      .split("T")[0];

    if (!/^(19|20)\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(dob)) {
      throw new Error(`Invalid generated DOB format: "${dob}"`);
    }

    return dob;
  }

  static generateRandomAddress(): string {
    return faker.location.streetAddress({
      useFullAddress: true,
    });
  }

  static generateRandomUsername(): string {
    const username =
      `${this.generateRandomFirstName()}${this.generateRandomLastName()}`.replace(
        /[^a-zA-Z]/g,
        "",
      );
    return username.toLowerCase();
  }

  static generateRandomPancardNumber(): string {
    return `${faker.string.alpha(5)}${faker.string.numeric(4)}${faker.string.alpha(1)}`;
  }

  static generateRandomAadharNumber(): string {
    return faker.string.numeric(12);
  }
}
