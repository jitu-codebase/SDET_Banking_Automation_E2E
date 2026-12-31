@database
Feature: Onboarding database persistence

  Scenario: Completed onboarding is saved in PostgreSQL
    Given admin logs in for database verification
    When user registers with a unique email
    And user submits personal details
    And user submits contact details
    And user submits current account details
    And user submits identity details
    And user submits source of income as "Salaried"
    And user accepts the declaration
    Then the onboarding details should be persisted in the database
