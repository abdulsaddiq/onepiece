from pathlib import Path
import sys
import unittest

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.services.auth_service import (  # noqa: E402
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)


class AuthServiceTests(unittest.TestCase):
    def test_password_hashing_and_verification(self):
        pw_hash = hash_password("ThousandSunny123!")
        self.assertTrue(pw_hash.startswith("scrypt$"))
        self.assertNotIn("ThousandSunny123!", pw_hash)
        self.assertTrue(verify_password("ThousandSunny123!", pw_hash))
        self.assertFalse(verify_password("wrong-password", pw_hash))
        self.assertFalse(verify_password("", pw_hash))

    def test_jwt_create_decode_tamper_and_expiry(self):
        token = create_access_token(user_id=42, email="luffy@grandline.sea", expires_minutes=15)
        payload = decode_access_token(token)
        self.assertEqual(payload["sub"], "42")
        self.assertEqual(payload["email"], "luffy@grandline.sea")

        parts = token.split(".")
        tampered = f"{parts[0]}.{parts[1]}.invalid_sig"
        with self.assertRaises(ValueError):
            decode_access_token(tampered)

        expired = create_access_token(user_id=42, email="luffy@grandline.sea", expires_minutes=-1)
        with self.assertRaises(ValueError):
            decode_access_token(expired)

        username_token = create_access_token(user_id=7, username="Zoro", expires_minutes=15)
        username_payload = decode_access_token(username_token)
        self.assertEqual(username_payload["sub"], "7")
        self.assertEqual(username_payload["username"], "Zoro")
        self.assertEqual(username_payload["email"], "")


if __name__ == "__main__":
    unittest.main()
