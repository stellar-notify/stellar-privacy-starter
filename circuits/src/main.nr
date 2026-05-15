// Age Range Proof Circuit
// Proves that a private age value satisfies: min_age <= age <= max_age
// WITHOUT revealing the actual age value.
//
// Public inputs:  min_age, max_age (the range bounds — visible to verifier)
// Private inputs: age             (the actual age — never revealed)
//
// This is a canonical ZK use-case: "prove you are over 18" without
// disclosing your date of birth.

fn main(
    // Private witness (never revealed on-chain)
    age: u32,

    // Public inputs (visible to the Soroban verifier contract)
    min_age: pub u32,
    max_age: pub u32,
) {
    // Assert age is within the declared range
    assert(age >= min_age, "Age is below minimum threshold");
    assert(age <= max_age, "Age exceeds maximum threshold");

    // Additional constraint: range must be valid
    assert(min_age <= max_age, "Invalid range: min_age exceeds max_age");
}

// ─── Tests ───────────────────────────────────────────────────────────────────

#[test]
fn test_valid_age_in_range() {
    // 25 is between 18 and 120 — should pass
    main(25, 18, 120);
}

#[test]
fn test_boundary_min() {
    // Exactly 18 — should pass (inclusive)
    main(18, 18, 120);
}

#[test]
fn test_boundary_max() {
    // Exactly 120 — should pass (inclusive)
    main(120, 18, 120);
}

#[test(should_fail)]
fn test_underage_fails() {
    // 17 is below 18 — should fail
    main(17, 18, 120);
}

#[test(should_fail)]
fn test_above_max_fails() {
    // 121 is above 120 — should fail
    main(121, 18, 120);
}
