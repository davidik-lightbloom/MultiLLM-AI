"""Redaction precision: what must be masked, and what must be left alone.

The privacy filter used to treat any run of 7-16 digits as a phone number or
card, which erased ordinary numbers from prompts ("987654321 / 9") and answers.
Over-masking is a quality bug, but under-masking is a leak, so every case below
is pinned in both directions. Card numbers are validated with the Luhn check.

These patterns are best-effort. They do not catch everything, and the privacy
page says so.
"""

import pytest

from ai_client import detect_sensitive_hits, redact_sensitive

# ---- must be masked ---------------------------------------------------------

MASKED = [
    ("email", "write to jane.doe@example.com today", "jane.doe@example.com"),
    ("openai key", "key sk-abcdefghijklmnopqrstuvwxyz1234", "sk-abcdefghijklmnopqrstuvwxyz1234"),
    ("us ssn", "ssn 123-45-6789 on file", "123-45-6789"),
    ("visa, spaced", "card 4111 1111 1111 1111 expires", "4111 1111 1111 1111"),
    ("visa, dashed", "card 4111-1111-1111-1111 expires", "4111-1111-1111-1111"),
    ("visa, plain", "card 4111111111111111 expires", "4111111111111111"),
    ("mastercard", "card 5555 5555 5555 4444", "5555 5555 5555 4444"),
    ("amex", "card 3782 822463 10005", "3782 822463 10005"),
    ("hungarian mobile, intl", "call +36 30 123 4567 now", "+36 30 123 4567"),
    ("hungarian mobile, national", "call 06 30 123 4567 now", "06 30 123 4567"),
    ("hungarian mobile, compact", "call +36301234567 now", "+36301234567"),
    ("us phone, parens", "call (415) 555-0132 now", "(415) 555-0132"),
    ("us phone, dashes", "call 415-555-0132 now", "415-555-0132"),
    ("us phone, intl", "call +1 415 555 0132 now", "+1 415 555 0132"),
    ("uk phone", "call +44 20 7946 0958 now", "+44 20 7946 0958"),
]


@pytest.mark.parametrize("label,text,secret", MASKED, ids=[m[0] for m in MASKED])
def test_sensitive_values_are_fully_masked(label, text, secret):
    out = redact_sensitive(text)
    assert "[REDACTED:" in out
    assert secret not in out
    # No half-masked remnants such as "+[REDACTED" or "([REDACTED" with the
    # opening punctuation of the secret left behind.
    assert "+[REDACTED" not in out and "([REDACTED" not in out
    assert detect_sensitive_hits(text)


# ---- must survive -----------------------------------------------------------

SURVIVES = [
    ("arithmetic operand", "What is 987654321 divided by 9?"),
    ("arithmetic result", "The answer is 109739369."),
    ("big product", "123456789 x 9 = 1111111101"),
    ("grouped number", "It is 1,111,111,101 in total."),
    ("speed of light", "299792458 metres per second"),
    ("year", "The wall fell in 1989."),
    ("pi", "pi is 3.14159265358979"),
    ("order id", "Order 4829103847 has shipped"),
    ("version", "upgrade to 4.2.1 or later"),
    ("iso date", "released on 2026-11-26"),
    ("percent", "revenue grew 12.5 percent"),
    ("hungarian grouped money", "price 1 250 000 forint"),
    ("plain prose", "Nothing sensitive here."),
]


@pytest.mark.parametrize("label,text", SURVIVES, ids=[s[0] for s in SURVIVES])
def test_ordinary_numbers_are_left_alone(label, text):
    assert redact_sensitive(text) == text
    assert detect_sensitive_hits(text) == []


# ---- the Luhn gate ----------------------------------------------------------


def test_a_digit_run_that_fails_the_luhn_check_is_not_called_a_card():
    assert "Credit card" not in detect_sensitive_hits("reference 4111 1111 1111 1112")
    assert "Credit card" in detect_sensitive_hits("reference 4111 1111 1111 1111")


def test_masking_is_idempotent():
    once = redact_sensitive("mail a@b.co and call +36 30 123 4567, card 4111 1111 1111 1111")
    assert redact_sensitive(once) == once
