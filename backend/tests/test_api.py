import os
import tempfile
import unittest
from unittest.mock import patch

import httpx
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.database import Base, get_db
from app.data.catalog import ABILITIES, POWERS
from app.data.examinations import EXAMINATIONS
from app.main import app
from app.models import Inventory, User
from app.providers.gemini_provider import GeminiProvider
from app.providers.mock_provider import MockAIProvider
from app.providers.ollama_provider import OllamaProvider
from app.services.rate_limit_service import reset_rate_limits


class GrandLineAPITests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls._tmpdir = tempfile.TemporaryDirectory()
        db_path = os.path.join(cls._tmpdir.name, "test_grand_line.db")
        cls.engine = create_engine(f"sqlite:///{db_path}", connect_args={"check_same_thread": False})
        cls.TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=cls.engine)
        Base.metadata.create_all(bind=cls.engine)

        def override_get_db():
            db = cls.TestingSessionLocal()
            try:
                yield db
            finally:
                db.close()

        app.dependency_overrides[get_db] = override_get_db
        cls.client = TestClient(app)

    @classmethod
    def tearDownClass(cls):
        app.dependency_overrides.clear()
        cls.engine.dispose()
        cls._tmpdir.cleanup()

    def setUp(self):
        reset_rate_limits()
        Base.metadata.drop_all(bind=self.engine)
        Base.metadata.create_all(bind=self.engine)
        db = self.TestingSessionLocal()
        user = User(
            id=1,
            email=None,
            username="Straw Voyager",
            title="Rookie Navigator",
            avatar="navigator",
            bounty=0,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        for power in POWERS:
            db.add(Inventory(user_id=user.id, power_id=power["id"], status="locked"))
        db.commit()
        self.user_id = user.id
        self.client.headers.clear()
        db.close()

    def test_public_api_requires_no_login(self):
        anon = TestClient(app)
        self.assertEqual(anon.get("/api/profile").status_code, 200)
        self.assertEqual(anon.get("/api/powers").status_code, 200)
        self.assertEqual(anon.get("/api/conversations").status_code, 200)

    def test_chat_and_history(self):
        with patch("app.main.get_provider", return_value=MockAIProvider()):
            res = self.client.post("/api/chat", json={"message": "Hello Grand Line", "power_ids": [], "ability": None})
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertTrue(data["demo"])
        self.assertIn("Hello Grand Line", data["message"])

        hist = self.client.get("/api/chat/history")
        self.assertEqual(hist.status_code, 200)
        conversations = hist.json()
        self.assertEqual(len(conversations), 1)
        self.assertEqual(len(conversations[0]["messages"]), 2)
        self.assertEqual(conversations[0]["messages"][0]["content"], "Hello Grand Line")

    def test_ollama_success_strips_thinking_and_sets_demo_false(self):
        class FakeResponse:
            def raise_for_status(self):
                return None

            def json(self):
                return {"message": {"content": "<think>internal reasoning</think>Set sail for Alabasta!"}}

        # Unlock and equip mera + observation
        for pid in ("mera", "observation"):
            correct = [row[2] for row in EXAMINATIONS[pid]]
            self.client.post("/api/examinations/submit", json={"power_id": pid, "answers": correct})
            self.client.post("/api/powers/equip", json={"power_id": pid, "equip": True})

        with (
            patch("app.main.get_provider", return_value=OllamaProvider("http://localhost:11434", "qwen3:4b")),
            patch("app.providers.ollama_provider.httpx.post", return_value=FakeResponse()) as mock_post,
        ):
            res = self.client.post(
                "/api/chat",
                json={"message": "Where next?", "power_ids": ["mera", "observation"], "ability": "future-sight"},
            )
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertFalse(data["demo"])
        self.assertEqual(data["message"], "Set sail for Alabasta!")
        sent_payload = mock_post.call_args.kwargs["json"]
        self.assertEqual(sent_payload["model"], "qwen3:4b")
        self.assertFalse(sent_payload["think"])
        self.assertIn("Mera Mera no Mi", sent_payload["messages"][0]["content"])
        self.assertIn("Observation Haki", sent_payload["messages"][0]["content"])

    def test_ollama_failure_returns_503(self):
        with (
            patch("app.main.get_provider", return_value=OllamaProvider("http://localhost:11434", "qwen3:4b")),
            patch("app.providers.ollama_provider.httpx.post", side_effect=httpx.ConnectError("Connection refused")),
        ):
            res = self.client.post("/api/chat", json={"message": "Hello?"})
        self.assertEqual(res.status_code, 503)
        self.assertIn("Could not connect to Ollama", res.json()["detail"])

    def test_greeting_no_power_and_gomu_personality(self):
        class FakeResponse:
            def raise_for_status(self):
                return None

            def json(self):
                return {"message": {"content": "Hello! How can I help?"}}

        with (
            patch("app.main.get_provider", return_value=OllamaProvider("http://localhost:11434", "qwen3:4b")),
            patch("app.providers.ollama_provider.httpx.post", return_value=FakeResponse()) as mock_post,
        ):
            res_none = self.client.post("/api/chat", json={"message": "Hi", "power_ids": []})
            self.assertEqual(res_none.status_code, 200)
            sys_none = mock_post.call_args.kwargs["json"]["messages"][0]["content"]
            self.assertIn("For simple greetings, use a short natural greeting.", sys_none)
            self.assertNotIn("Subtle tone", sys_none)

        # Unlock and equip gomu
        correct_gomu = [row[2] for row in EXAMINATIONS["gomu"]]
        self.client.post("/api/examinations/submit", json={"power_id": "gomu", "answers": correct_gomu})
        self.client.post("/api/powers/equip", json={"power_id": "gomu", "equip": True})

        with (
            patch("app.main.get_provider", return_value=OllamaProvider("http://localhost:11434", "qwen3:4b")),
            patch("app.providers.ollama_provider.httpx.post", return_value=FakeResponse()) as mock_post,
        ):
            res_gomu = self.client.post("/api/chat", json={"message": "Hi", "power_ids": ["gomu"]})
            self.assertEqual(res_gomu.status_code, 200)
            sys_gomu = mock_post.call_args.kwargs["json"]["messages"][0]["content"]
            self.assertIn("Gomu Gomu no Mi", sys_gomu)
            self.assertIn("without forcing jokes or roleplay", sys_gomu)

    def test_technical_question_with_ope_personality(self):
        class FakeResponse:
            def raise_for_status(self):
                return None

            def json(self):
                return {"message": {"content": "Use an index on user_id to speed up lookups."}}

        # Unlock and equip ope
        correct_ope = [row[2] for row in EXAMINATIONS["ope"]]
        self.client.post("/api/examinations/submit", json={"power_id": "ope", "answers": correct_ope})
        self.client.post("/api/powers/equip", json={"power_id": "ope", "equip": True})

        with (
            patch("app.main.get_provider", return_value=OllamaProvider("http://localhost:11434", "qwen3:4b")),
            patch("app.providers.ollama_provider.httpx.post", return_value=FakeResponse()) as mock_post,
        ):
            res = self.client.post("/api/chat", json={"message": "How do I speed up SQLite queries?", "power_ids": ["ope"]})
        self.assertEqual(res.status_code, 200)
        sys_ope = mock_post.call_args.kwargs["json"]["messages"][0]["content"]
        self.assertIn("Ope Ope no Mi", sys_ope)
        self.assertIn("Prioritize usefulness over roleplay.", sys_ope)

    def test_separate_thinking_field_and_malformed_think_tags_never_leak(self):
        class SeparateThinkingResponse:
            def raise_for_status(self):
                return None

            def json(self):
                return {"message": {"thinking": "Secret internal plan", "content": "Here is your answer."}}

        class UnclosedThinkResponse:
            def raise_for_status(self):
                return None

            def json(self):
                return {"message": {"content": "Clean answer.<think>unclosed reasoning leak"}}

        with (
            patch("app.main.get_provider", return_value=OllamaProvider("http://localhost:11434", "qwen3:4b")),
            patch("app.providers.ollama_provider.httpx.post", return_value=SeparateThinkingResponse()),
        ):
            res1 = self.client.post("/api/chat", json={"message": "Test 1"})
        self.assertEqual(res1.status_code, 200)
        self.assertEqual(res1.json()["message"], "Here is your answer.")
        self.assertNotIn("Secret internal plan", res1.json()["message"])

        with (
            patch("app.main.get_provider", return_value=OllamaProvider("http://localhost:11434", "qwen3:4b")),
            patch("app.providers.ollama_provider.httpx.post", return_value=UnclosedThinkResponse()),
        ):
            res2 = self.client.post("/api/chat", json={"message": "Test 2"})
        self.assertEqual(res2.status_code, 200)
        self.assertEqual(res2.json()["message"], "Clean answer.")
        self.assertNotIn("unclosed reasoning leak", res2.json()["message"])

    def test_missing_opening_think_tag_and_empty_after_removal(self):
        class MissingOpeningTagResponse:
            def raise_for_status(self):
                return None

            def json(self):
                return {"message": {"content": "Extensive internal reasoning before tag.</think>Final user answer."}}

        class EmptyAfterRemovalResponse:
            def raise_for_status(self):
                return None

            def json(self):
                return {"message": {"content": "Only internal reasoning here.</think>   "}}

        with (
            patch("app.main.get_provider", return_value=OllamaProvider("http://localhost:11434", "qwen3:4b")),
            patch("app.providers.ollama_provider.httpx.post", return_value=MissingOpeningTagResponse()),
        ):
            res1 = self.client.post("/api/chat", json={"message": "Explain"})
        self.assertEqual(res1.status_code, 200)
        self.assertEqual(res1.json()["message"], "Final user answer.")
        self.assertNotIn("Extensive internal reasoning", res1.json()["message"])

        with (
            patch("app.main.get_provider", return_value=OllamaProvider("http://localhost:11434", "qwen3:4b")),
            patch("app.providers.ollama_provider.httpx.post", return_value=EmptyAfterRemovalResponse()),
        ):
            res2 = self.client.post("/api/chat", json={"message": "Explain"})
        self.assertEqual(res2.status_code, 503)
        self.assertIn("empty response", res2.json()["detail"])

    def test_phase3_abilities_ownership_and_validation(self):
        # 1. Unknown ability ID -> 400
        res_unknown = self.client.post("/api/chat", json={"message": "Hi", "ability": "non-existent"})
        self.assertEqual(res_unknown.status_code, 400)

        # 2. Locked power ability -> 403 (even if spoofed in power_ids)
        res_locked = self.client.post(
            "/api/chat",
            json={"message": "Hi", "power_ids": ["gomu"], "ability": "rubber-creativity"},
        )
        self.assertEqual(res_locked.status_code, 403)

        # 3. Spoofed power_ids without ability are ignored (no personality injected)
        with patch("app.main.get_provider", return_value=MockAIProvider()) as mock_prov:
            res_spoof = self.client.post("/api/chat", json={"message": "Hi", "power_ids": ["ope"]})
        self.assertEqual(res_spoof.status_code, 200)

        # 4. Unlocked but unequipped power ability -> 403
        correct_gomu = [row[2] for row in EXAMINATIONS["gomu"]]
        self.client.post("/api/examinations/submit", json={"power_id": "gomu", "answers": correct_gomu})
        res_unequipped = self.client.post("/api/chat", json={"message": "Hi", "ability": "rubber-creativity"})
        self.assertEqual(res_unequipped.status_code, 403)

        # 5. Each of the 7 abilities works when its owner power is unlocked & equipped,
        #    and injects its task_instruction into the system prompt.
        class FakeResponse:
            def raise_for_status(self):
                return None

            def json(self):
                return {"message": {"content": "Verified response."}}

        for ability_id, ability_data in ABILITIES.items():
            owner = ability_data["owner_power_id"]
            correct = [row[2] for row in EXAMINATIONS[owner]]
            self.client.post("/api/examinations/submit", json={"power_id": owner, "answers": correct})
            self.client.post("/api/powers/equip", json={"power_id": owner, "equip": True})

            with (
                patch("app.main.get_provider", return_value=OllamaProvider("http://localhost:11434", "qwen3:4b")),
                patch("app.providers.ollama_provider.httpx.post", return_value=FakeResponse()) as mock_post,
            ):
                res = self.client.post("/api/chat", json={"message": "Analyze this", "ability": ability_id})
            self.assertEqual(res.status_code, 200)
            sys_prompt = mock_post.call_args.kwargs["json"]["messages"][0]["content"]
            self.assertIn(ability_data["task_instruction"], sys_prompt)
            self.assertIn(ability_data["name"], sys_prompt)

    def test_exam_scoring_and_unlock(self):
        # Fail exam (< 50%)
        wrong_answers = [99] * len(EXAMINATIONS["gomu"])
        res = self.client.post("/api/examinations/submit", json={"power_id": "gomu", "answers": wrong_answers})
        self.assertEqual(res.status_code, 200)
        self.assertFalse(res.json()["passed"])
        self.assertEqual(res.json()["score"], 0.0)

        # Verify still locked
        powers = {p["id"]: p for p in self.client.get("/api/powers").json()}
        self.assertEqual(powers["gomu"]["status"], "locked")

        # Pass exam (>= 50%)
        correct_answers = [row[2] for row in EXAMINATIONS["gomu"]]
        res = self.client.post("/api/examinations/submit", json={"power_id": "gomu", "answers": correct_answers})
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.json()["passed"])
        self.assertEqual(res.json()["score"], 100.0)

        powers = {p["id"]: p for p in self.client.get("/api/powers").json()}
        self.assertEqual(powers["gomu"]["status"], "unlocked")
        self.assertEqual(self.client.get("/api/profile").json()["bounty"], 500)

    def test_equip_slot_restrictions_and_seal_recovery(self):
        # Locked power cannot be equipped
        res = self.client.post("/api/powers/equip", json={"power_id": "gomu", "equip": True})
        self.assertEqual(res.status_code, 403)

        # Unlock gomu and mera
        for pid in ("gomu", "mera", "observation"):
            correct = [row[2] for row in EXAMINATIONS[pid]]
            self.client.post("/api/examinations/submit", json={"power_id": pid, "answers": correct})

        # Equip gomu + observation (1 fruit + 1 haki allowed)
        self.client.post("/api/powers/equip", json={"power_id": "gomu", "equip": True})
        self.client.post("/api/powers/equip", json={"power_id": "observation", "equip": True})
        powers = {p["id"]: p for p in self.client.get("/api/powers").json()}
        self.assertTrue(powers["gomu"]["equipped"])
        self.assertTrue(powers["observation"]["equipped"])

        # Equipping mera unequips gomu, keeps observation
        self.client.post("/api/powers/equip", json={"power_id": "mera", "equip": True})
        powers = {p["id"]: p for p in self.client.get("/api/powers").json()}
        self.assertFalse(powers["gomu"]["equipped"])
        self.assertTrue(powers["mera"]["equipped"])
        self.assertTrue(powers["observation"]["equipped"])

        # Seal mera -> unequips and marks sealed
        res = self.client.post("/api/powers/mera/seal")
        self.assertEqual(res.status_code, 200)
        powers = {p["id"]: p for p in self.client.get("/api/powers").json()}
        self.assertEqual(powers["mera"]["status"], "sealed")
        self.assertFalse(powers["mera"]["equipped"])

        # Recover mera via exam
        correct = [row[2] for row in EXAMINATIONS["mera"]]
        self.client.post("/api/examinations/submit", json={"power_id": "mera", "answers": correct})
        powers = {p["id"]: p for p in self.client.get("/api/powers").json()}
        self.assertEqual(powers["mera"]["status"], "unlocked")

    def test_sailmap_conversations_crud_search_and_archive(self):
        with patch("app.main.get_provider", return_value=MockAIProvider()):
            # Create two conversations
            c1 = self.client.post("/api/chat", json={"message": "Chart a course to Alabasta"}).json()
            c2 = self.client.post("/api/chat", json={"message": "Explain Log Pose magnetism"}).json()
        cid1, cid2 = c1["conversation_id"], c2["conversation_id"]
        self.assertIn("Alabasta", c1["title"])

        # List conversations (sorted by recent activity)
        listed = self.client.get("/api/conversations").json()
        self.assertEqual(len(listed), 2)
        self.assertEqual(listed[0]["id"], cid2)
        self.assertEqual(listed[0]["message_count"], 2)

        # Search by title or message content
        search_res = self.client.get("/api/conversations", params={"q": "Alabasta"}).json()
        self.assertEqual(len(search_res), 1)
        self.assertEqual(search_res[0]["id"], cid1)

        # Rename conversation
        renamed = self.client.patch(f"/api/conversations/{cid1}", json={"title": "Alabasta Expedition"}).json()
        self.assertEqual(renamed["title"], "Alabasta Expedition")

        # Get full conversation detail
        detail = self.client.get(f"/api/conversations/{cid1}").json()
        self.assertEqual(detail["title"], "Alabasta Expedition")
        self.assertEqual(len(detail["messages"]), 2)

        # Archive and restore
        self.client.post(f"/api/conversations/{cid1}/archive", json={"archived": True})
        active_only = self.client.get("/api/conversations").json()
        self.assertEqual(len(active_only), 1)
        with_archived = self.client.get("/api/conversations", params={"include_archived": "true"}).json()
        self.assertEqual(len(with_archived), 2)
        self.client.post(f"/api/conversations/{cid1}/archive", json={"archived": False})
        self.assertEqual(len(self.client.get("/api/conversations").json()), 2)

        # Delete conversation
        deleted = self.client.delete(f"/api/conversations/{cid2}")
        self.assertEqual(deleted.status_code, 200)
        self.assertEqual(self.client.get(f"/api/conversations/{cid2}").status_code, 404)
        self.assertEqual(len(self.client.get("/api/conversations").json()), 1)

    def test_phase2_attachments_upload_chat_security_and_cleanup(self):
        from pathlib import Path
        from app.core.config import settings

        png_bytes = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR"
        pdf_bytes = b"Hello Grand Line"

        # 1 & 2. Successful image and document upload (creates conversation if omitted)
        up_img = self.client.post(
            "/api/attachments/upload",
            files=[("files", ("map.png", png_bytes, "image/png"))],
        )
        self.assertEqual(up_img.status_code, 200)
        cid = up_img.json()["conversation_id"]
        att_img = up_img.json()["attachments"][0]
        self.assertEqual(att_img["media_type"], "image")
        self.assertNotIn("storage_path", att_img)

        up_doc = self.client.post(
            "/api/attachments/upload",
            data={"conversation_id": str(cid)},
            files=[("files", ("log.txt", pdf_bytes, "text/plain"))],
        )
        self.assertEqual(up_doc.status_code, 200)
        att_doc = up_doc.json()["attachments"][0]
        self.assertEqual(att_doc["media_type"], "document")

        # 3 & 4. Multiple attachments on one attachment-only message
        with patch("app.main.get_provider", return_value=MockAIProvider()):
            chat_res = self.client.post(
                "/api/chat",
                json={"conversation_id": cid, "message": "", "attachment_ids": [att_img["id"], att_doc["id"]]},
            )
        self.assertEqual(chat_res.status_code, 200)

        # 13. Conversation history returns attachment metadata
        detail = self.client.get(f"/api/conversations/{cid}").json()
        self.assertEqual(len(detail["messages"][0]["attachments"]), 2)
        history = self.client.get("/api/chat/history").json()
        conv_hist = next(c for c in history if c["id"] == cid)
        self.assertEqual(len(conv_hist["messages"][0]["attachments"]), 2)

        # 9. Attachment retrieval (metadata + file)
        meta_res = self.client.get(f"/api/attachments/{att_img['id']}")
        self.assertEqual(meta_res.status_code, 200)
        file_res = self.client.get(f"/api/attachments/{att_img['id']}/file")
        self.assertEqual(file_res.status_code, 200)
        self.assertEqual(file_res.content, png_bytes)

        # 5. Invalid extension
        bad_ext = self.client.post(
            "/api/attachments/upload",
            data={"conversation_id": str(cid)},
            files=[("files", ("script.exe", b"MZ\x90\x00", "application/octet-stream"))],
        )
        self.assertEqual(bad_ext.status_code, 400)

        # 6. MIME mismatch
        bad_mime = self.client.post(
            "/api/attachments/upload",
            data={"conversation_id": str(cid)},
            files=[("files", ("fake.png", png_bytes, "application/pdf"))],
        )
        self.assertEqual(bad_mime.status_code, 400)

        # 7. Oversized file
        with patch.object(settings, "max_image_size_bytes", 10):
            too_big = self.client.post(
                "/api/attachments/upload",
                data={"conversation_id": str(cid)},
                files=[("files", ("big.png", png_bytes + b"0" * 32, "image/png"))],
            )
        self.assertEqual(too_big.status_code, 413)

        # 8. Missing conversation
        missing_conv = self.client.post(
            "/api/attachments/upload",
            data={"conversation_id": "999999"},
            files=[("files", ("map.png", png_bytes, "image/png"))],
        )
        self.assertEqual(missing_conv.status_code, 404)

        # 14. Archived conversations retain attachments
        self.client.post(f"/api/conversations/{cid}/archive", json={"archived": True})
        self.assertEqual(len(self.client.get(f"/api/conversations/{cid}").json()["messages"][0]["attachments"]), 2)

        # 10. Attachment deletion
        del_att = self.client.delete(f"/api/attachments/{att_img['id']}")
        self.assertEqual(del_att.status_code, 200)
        self.assertEqual(self.client.get(f"/api/attachments/{att_img['id']}").status_code, 404)

        # 11. Conversation deletion cleans up associated files
        doc_path = Path(settings.upload_dir).resolve() / "document"
        before_files = list(doc_path.glob("*")) if doc_path.exists() else []
        self.assertTrue(len(before_files) >= 1)
        self.client.delete(f"/api/conversations/{cid}")
        self.assertEqual(self.client.get(f"/api/attachments/{att_doc['id']}").status_code, 404)

    def test_phase3_image_document_and_video_understanding(self):
        import io
        from pathlib import Path
        from docx import Document
        import openpyxl
        from app.core.config import settings
        from app.services.document_service import select_relevant_chunks

        png_bytes = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR"

        # 1. Missing vision model returns clear 400
        up_img = self.client.post(
            "/api/attachments/upload",
            files=[("files", ("chart.png", png_bytes, "image/png"))],
        )
        cid = up_img.json()["conversation_id"]
        att_id = up_img.json()["attachments"][0]["id"]

        with (
            patch("app.main.get_provider", return_value=OllamaProvider("http://localhost:11434", "qwen3:4b")),
            patch.object(settings, "ollama_vision_model", ""),
        ):
            res_no_vision = self.client.post(
                "/api/chat",
                json={"conversation_id": cid, "message": "Describe this", "attachment_ids": [att_id]},
            )
        self.assertEqual(res_no_vision.status_code, 400)
        self.assertIn("OLLAMA_VISION_MODEL", res_no_vision.json()["detail"])

        # 2. Vision model integration passes base64 images and uses OLLAMA_VISION_MODEL
        class VisionResp:
            def raise_for_status(self):
                return None

            def json(self):
                return {"message": {"content": "I see a nautical chart."}}

        with (
            patch("app.main.get_provider", return_value=OllamaProvider("http://localhost:11434", "qwen3:4b")),
            patch.object(settings, "ollama_vision_model", "qwen2.5vl:7b"),
            patch("app.providers.ollama_provider.httpx.post", return_value=VisionResp()) as mock_post,
        ):
            res_vision = self.client.post(
                "/api/chat",
                json={"conversation_id": cid, "message": "What is in this image?", "attachment_ids": [att_id]},
            )
        self.assertEqual(res_vision.status_code, 200)
        self.assertEqual(res_vision.json()["message"], "I see a nautical chart.")
        sent_payload = mock_post.call_args.kwargs["json"]
        self.assertEqual(sent_payload["model"], "qwen2.5vl:7b")
        self.assertTrue(len(sent_payload["messages"][-1]["images"]) == 1)

        # 3. DOCX, CSV, XLSX extraction + chunking
        docx_buf = io.BytesIO()
        doc = Document()
        doc.add_heading("Grand Line Log", level=1)
        doc.add_paragraph("Alabasta is a desert kingdom.")
        doc.save(docx_buf)

        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = "Bounties"
        ws.append(["Name", "Bounty"])
        ws.append(["Luffy", 3000000000])
        xlsx_buf = io.BytesIO()
        wb.save(xlsx_buf)

        up_docs = self.client.post(
            "/api/attachments/upload",
            data={"conversation_id": str(cid)},
            files=[
                ("files", ("notes.docx", docx_buf.getvalue(), "application/vnd.openxmlformats-officedocument.wordprocessingml.document")),
                ("files", ("bounties.xlsx", xlsx_buf.getvalue(), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")),
                ("files", ("crew.csv", b"name,role\nZoro,Swordsman\nNami,Navigator\n", "text/csv")),
            ],
        )
        self.assertEqual(up_docs.status_code, 200)
        doc_ids = [a["id"] for a in up_docs.json()["attachments"]]

        with patch("app.main.get_provider", return_value=MockAIProvider()):
            res_docs = self.client.post(
                "/api/chat",
                json={"conversation_id": cid, "message": "Summarize Alabasta and bounties", "attachment_ids": doc_ids},
            )
        self.assertEqual(res_docs.status_code, 200)

        # Follow-up question without attachment_ids reuses conversation attachment context
        with patch("app.main.get_provider", return_value=MockAIProvider()):
            res_followup = self.client.post(
                "/api/chat",
                json={"conversation_id": cid, "message": "What was Zoro's role?"},
            )
        self.assertEqual(res_followup.status_code, 200)

        # Large-document chunking
        long_text = ("filler text " * 200) + "\nTarget keyword: Laugh Tale\n" + ("more filler " * 200)
        chunked = select_relevant_chunks(long_text, "Laugh Tale", max_chars=1500)
        self.assertIn("Laugh Tale", chunked)
        self.assertLessEqual(len(chunked), 1600)

        # 4. Missing FFmpeg error for video
        mp4_bytes = b"\x00\x00\x00\x18ftypmp42\x00\x00\x00\x00mp42isom"
        up_vid = self.client.post(
            "/api/attachments/upload",
            data={"conversation_id": str(cid)},
            files=[("files", ("clip.mp4", mp4_bytes, "video/mp4"))],
        )
        vid_id = up_vid.json()["attachments"][0]["id"]
        with patch("app.services.video_service.shutil.which", return_value=None):
            res_no_ffmpeg = self.client.post(
                "/api/chat",
                json={"conversation_id": cid, "message": "Summarize video", "attachment_ids": [vid_id]},
            )
        self.assertEqual(res_no_ffmpeg.status_code, 422)
        self.assertIn("FFmpeg", res_no_ffmpeg.json()["detail"])

        # Cleanup
        self.client.delete(f"/api/conversations/{cid}")

    def test_phase4_voice_stt_and_tts(self):
        from pathlib import Path
        import tempfile
        from app.core.config import settings

        # 1. Voice status & voices list
        st = self.client.get("/api/voice/status")
        self.assertEqual(st.status_code, 200)
        self.assertIn("stt", st.json())
        self.assertIn("tts", st.json())

        # 2. Empty audio -> 400
        res_empty = self.client.post(
            "/api/voice/transcribe",
            files={"file": ("empty.webm", b"", "audio/webm")},
        )
        self.assertEqual(res_empty.status_code, 400)

        # 3. Invalid audio format -> 400
        res_bad_ext = self.client.post(
            "/api/voice/transcribe",
            files={"file": ("bad.exe", b"MZ\x90\x00", "application/octet-stream")},
        )
        self.assertEqual(res_bad_ext.status_code, 400)

        # 4. Oversized recording -> 400
        with patch.object(settings, "max_audio_size_bytes", 5):
            res_big = self.client.post(
                "/api/voice/transcribe",
                files={"file": ("long.webm", b"1234567890", "audio/webm")},
            )
        self.assertEqual(res_big.status_code, 400)

        # 5. Missing transcription model -> 503
        with patch("app.services.voice_service._get_whisper_model", side_effect=RuntimeError("Model missing")):
            res_no_model = self.client.post(
                "/api/voice/transcribe",
                files={"file": ("clip.wav", b"RIFF\x00\x00\x00\x00WAVE", "audio/wav")},
            )
        self.assertEqual(res_no_model.status_code, 503)

        # 6. Valid audio transcription & language detection
        class FakeSeg:
            text = "Set sail for Laugh Tale"

        class FakeInfo:
            language = "en"
            language_probability = 0.98

        class FakeModel:
            def transcribe(self, path, beam_size=5):
                return [FakeSeg()], FakeInfo()

        with patch("app.services.voice_service._get_whisper_model", return_value=FakeModel()):
            res_ok = self.client.post(
                "/api/voice/transcribe",
                files={"file": ("clip.wav", b"RIFF\x00\x00\x00\x00WAVE", "audio/wav")},
            )
        self.assertEqual(res_ok.status_code, 200)
        self.assertEqual(res_ok.json()["text"], "Set sail for Laugh Tale")
        self.assertEqual(res_ok.json()["language"], "en")

        # 7. Missing TTS engine -> 503
        with patch("app.services.voice_service.shutil.which", return_value=None):
            res_no_tts = self.client.post("/api/voice/speak", json={"text": "Ahoy"})
        self.assertEqual(res_no_tts.status_code, 503)

        # 8. Invalid voice selection -> 400 & successful TTS generation -> 200 WAV
        with tempfile.TemporaryDirectory() as vdir:
            (Path(vdir) / "en_US-lessac.onnx").write_bytes(b"fake-onnx")
            with (
                patch.object(settings, "piper_voice_dir", vdir),
                patch("app.services.voice_service.shutil.which", return_value="piper"),
            ):
                res_bad_voice = self.client.post(
                    "/api/voice/speak",
                    json={"text": "Ahoy", "voice": "nonexistent"},
                )
                self.assertEqual(res_bad_voice.status_code, 400)

                def fake_piper(cmd, input, text, capture_output, timeout, check):
                    out_idx = cmd.index("--output_file") + 1
                    Path(cmd[out_idx]).write_bytes(b"RIFF\x24\x00\x00\x00WAVEfmt ")
                    class Proc:
                        returncode = 0
                    return Proc()

                with patch("app.services.voice_service.subprocess.run", side_effect=fake_piper):
                    res_tts = self.client.post(
                        "/api/voice/speak",
                        json={"text": "Ahoy, navigator!", "voice": "en_US-lessac", "speed": 1.1},
                    )
                self.assertEqual(res_tts.status_code, 200)
                self.assertEqual(res_tts.headers["content-type"], "audio/wav")
                self.assertTrue(res_tts.content.startswith(b"RIFF"))

    def test_gemini_provider_routing_chat_and_battle(self):
        from app.core.config import settings
        from app.services.ai_service import get_provider

        with (
            patch.object(settings, "ai_provider", "gemini"),
            patch.object(settings, "gemini_api_key", "test-key"),
            patch.object(settings, "gemini_model", "gemini-2.5-flash"),
        ):
            selected = get_provider()
            self.assertIsInstance(selected, GeminiProvider)
            self.assertEqual(selected.model, "gemini-2.5-flash")

        with (
            patch.object(settings, "ai_provider", "ollama"),
            patch.object(settings, "ollama_model", "qwen3:4b"),
        ):
            self.assertIsInstance(get_provider(), OllamaProvider)

        with patch.object(settings, "ai_provider", "mock"):
            self.assertIsInstance(get_provider(), MockAIProvider)

        # Unlock & equip ope + room ability
        correct_ope = [row[2] for row in EXAMINATIONS["ope"]]
        self.client.post("/api/examinations/submit", json={"power_id": "ope", "answers": correct_ope})
        self.client.post("/api/powers/equip", json={"power_id": "ope", "equip": True})

        mock_gemini = GeminiProvider(api_key="test-key", model="gemini-2.5-flash")
        with (
            patch("app.main.get_provider", return_value=mock_gemini),
            patch.object(mock_gemini, "generate", return_value="Gemini structured plan.") as mock_gen,
        ):
            chat_res = self.client.post("/api/chat", json={"message": "Plan our route", "ability": "room"})
        self.assertEqual(chat_res.status_code, 200)
        self.assertFalse(chat_res.json()["demo"])
        self.assertEqual(chat_res.json()["message"], "Gemini structured plan.")
        self.assertIn("Ope Ope no Mi", mock_gen.call_args.args[1])
        self.assertIn(ABILITIES["room"]["task_instruction"], mock_gen.call_args.args[1])

        with (
            patch("app.main.get_provider", return_value=mock_gemini),
            patch.object(mock_gemini, "generate", return_value="Winner: Monkey D. Luffy\nReason: Gear 5 durability.") as mock_battle_gen,
        ):
            battle_res = self.client.post(
                "/api/battle",
                json={"fighter_1": "Monkey D. Luffy", "fighter_2": "Roronoa Zoro"},
            )
        self.assertEqual(battle_res.status_code, 200)
        self.assertEqual(battle_res.json()["winner"], "Monkey D. Luffy")
        self.assertEqual(mock_battle_gen.call_args.kwargs["messages"][0]["role"], "user")

        # Missing GEMINI_API_KEY propagates cleanly as 503 on chat and 502 on battle
        unconfigured = GeminiProvider(api_key="", model="gemini-2.5-flash")
        with patch("app.main.get_provider", return_value=unconfigured):
            self.assertEqual(self.client.post("/api/chat", json={"message": "Hi"}).status_code, 503)
            self.assertEqual(
                self.client.post("/api/battle", json={"fighter_1": "Luffy", "fighter_2": "Zoro"}).status_code,
                502,
            )

    def legacy_multiuser_auth_ownership_isolation_and_rate_limits(self):
        from app.core.config import settings

        anon = TestClient(app)
        # Unauthenticated protected calls fail with 401
        self.assertEqual(anon.get("/api/profile").status_code, 401)
        self.assertEqual(anon.get("/api/powers").status_code, 401)
        self.assertEqual(anon.get("/api/conversations").status_code, 401)
        self.assertEqual(anon.post("/api/chat", json={"message": "Hello"}).status_code, 401)

        # Register two independent users
        r1 = anon.post(
            "/api/auth/register",
            json={
                "email": "zoro@grandline.sea",
                "password": "ThreeSwords123!",
                "username": "Roronoa Zoro",
                "title": "Pirate Hunter",
                "avatar": "swordsman",
            },
        )
        self.assertEqual(r1.status_code, 200)
        t1 = r1.json()["access_token"]
        h1 = {"Authorization": f"Bearer {t1}"}

        r2 = anon.post(
            "/api/auth/register",
            json={
                "email": "nami@grandline.sea",
                "password": "ClimaTact123!",
                "username": "Cat Burglar Nami",
                "title": "Master Navigator",
                "avatar": "navigator",
            },
        )
        self.assertEqual(r2.status_code, 200)
        t2 = r2.json()["access_token"]
        h2 = {"Authorization": f"Bearer {t2}"}

        # Duplicate email fails with 409, wrong password fails with 401, valid login succeeds
        self.assertEqual(
            anon.post(
                "/api/auth/register",
                json={"email": "zoro@grandline.sea", "password": "ThreeSwords123!", "username": "Dup"},
            ).status_code,
            409,
        )
        self.assertEqual(
            anon.post("/api/auth/login", json={"email": "zoro@grandline.sea", "password": "WrongPassword"}).status_code,
            401,
        )
        login_res = anon.post("/api/auth/login", json={"email": "zoro@grandline.sea", "password": "ThreeSwords123!"})
        self.assertEqual(login_res.status_code, 200)

        # Both users can unlock and own the exact same power ("gomu") independently
        correct_gomu = [row[2] for row in EXAMINATIONS["gomu"]]
        self.assertEqual(anon.post("/api/examinations/submit", headers=h1, json={"power_id": "gomu", "answers": correct_gomu}).status_code, 200)
        self.assertEqual(anon.post("/api/examinations/submit", headers=h2, json={"power_id": "gomu", "answers": correct_gomu}).status_code, 200)
        self.assertEqual(anon.post("/api/powers/equip", headers=h1, json={"power_id": "gomu", "equip": True}).status_code, 200)

        # User 2's gomu remains unlocked but NOT equipped
        u2_powers = {p["id"]: p for p in anon.get("/api/powers", headers=h2).json()}
        self.assertEqual(u2_powers["gomu"]["status"], "unlocked")
        self.assertFalse(u2_powers["gomu"]["equipped"])

        # Profile editing & avatar persistence per user
        patch_u1 = anon.patch("/api/profile", headers=h1, json={"username": "King of Hell", "avatar": "captain"})
        self.assertEqual(patch_u1.status_code, 200)
        self.assertEqual(anon.get("/api/profile", headers=h1).json()["username"], "King of Hell")
        self.assertEqual(anon.get("/api/profile", headers=h2).json()["username"], "Cat Burglar Nami")

        # User 1 creates conversation + uploads attachment + runs battle
        with patch("app.main.get_provider", return_value=MockAIProvider()):
            chat_u1 = anon.post("/api/chat", headers=h1, json={"message": "Secret Wano route"})
            self.assertEqual(chat_u1.status_code, 200)
            cid_u1 = chat_u1.json()["conversation_id"]

            up_u1 = anon.post(
                "/api/attachments/upload",
                headers=h1,
                data={"conversation_id": str(cid_u1)},
                files=[("files", ("secret.txt", b"Road Poneglyph clues", "text/plain"))],
            )
            self.assertEqual(up_u1.status_code, 200)
            att_u1 = up_u1.json()["attachments"][0]["id"]

            battle_u1 = anon.post(
                "/api/battle",
                headers=h1,
                json={"fighter_1": "Zoro", "fighter_2": "King"},
            )
            self.assertEqual(battle_u1.status_code, 200)
            bid_u1 = battle_u1.json()["id"]

        # User 2 sees empty lists for User 1's conversations and battles
        self.assertEqual(len(anon.get("/api/conversations", headers=h2).json()), 0)
        self.assertEqual(len(anon.get("/api/battles", headers=h2).json()), 0)

        # User 2 is strictly blocked (403) from reading/modifying/deleting User 1's IDs
        self.assertEqual(anon.get(f"/api/conversations/{cid_u1}", headers=h2).status_code, 403)
        self.assertEqual(anon.patch(f"/api/conversations/{cid_u1}", headers=h2, json={"title": "Hijacked"}).status_code, 403)
        self.assertEqual(anon.delete(f"/api/conversations/{cid_u1}", headers=h2).status_code, 403)
        self.assertEqual(anon.post("/api/chat", headers=h2, json={"conversation_id": cid_u1, "message": "Spy"}).status_code, 403)
        self.assertEqual(anon.get(f"/api/attachments/{att_u1}", headers=h2).status_code, 403)
        self.assertEqual(anon.get(f"/api/attachments/{att_u1}/file", headers=h2).status_code, 403)
        self.assertEqual(anon.delete(f"/api/attachments/{att_u1}", headers=h2).status_code, 403)
        self.assertEqual(anon.delete(f"/api/battles/{bid_u1}", headers=h2).status_code, 403)

        # Owner can download media with ?token= query param; non-owner gets 403; bad token gets 401
        self.assertEqual(anon.get(f"/api/attachments/{att_u1}/file", params={"token": t1}).status_code, 200)
        self.assertEqual(anon.get(f"/api/attachments/{att_u1}/file", params={"token": t2}).status_code, 403)
        self.assertEqual(anon.get(f"/api/attachments/{att_u1}/file").status_code, 401)

        # Rate limit enforcement on chat endpoint
        reset_rate_limits()
        with (
            patch.object(settings, "rate_limit_chat_per_minute", 2),
            patch("app.main.get_provider", return_value=MockAIProvider()),
        ):
            self.assertEqual(anon.post("/api/chat", headers=h2, json={"message": "One"}).status_code, 200)
            self.assertEqual(anon.post("/api/chat", headers=h2, json={"message": "Two"}).status_code, 200)
            self.assertEqual(anon.post("/api/chat", headers=h2, json={"message": "Three"}).status_code, 429)

    def legacy_ultimate_completion_sprint_features(self):
        reset_rate_limits()
        anon = TestClient(app)
        # Username-only registration (no email / Gmail required)
        u1_res = anon.post(
            "/api/auth/register",
            json={"username": "Luffy", "password": "MeatLover123!"},
        )
        self.assertEqual(u1_res.status_code, 200)
        u1 = u1_res.json()
        u2_res = anon.post(
            "/api/auth/register",
            json={"username": "Law", "password": "RoomTact123!"},
        )
        self.assertEqual(u2_res.status_code, 200)
        u2 = u2_res.json()
        h1 = {"Authorization": f"Bearer {u1['access_token']}"}
        h2 = {"Authorization": f"Bearer {u2['access_token']}"}

        # Case-insensitive duplicate username blocked on register & profile edit; username login works
        self.assertEqual(
            anon.post("/api/auth/register", json={"username": "luffy", "password": "AnotherPassword123!"}).status_code,
            409,
        )
        self.assertEqual(
            anon.post("/api/auth/login", json={"username": "luffy", "password": "MeatLover123!"}).status_code,
            200,
        )
        self.assertEqual(anon.patch("/api/profile", headers=h2, json={"username": "LUFFY"}).status_code, 409)

        # All 18 powers & 5-question examinations are registered cleanly
        powers_list = anon.get("/api/powers", headers=h1).json()
        self.assertEqual(len(powers_list), 18)
        for power in powers_list:
            exam_res = anon.get(f"/api/examinations/{power['id']}", headers=h1)
            self.assertEqual(exam_res.status_code, 200)
            self.assertEqual(len(exam_res.json()["questions"]), 5)

        # First unlock awards +500 bounty; sealing and recovering does NOT re-award bounty
        correct_gomu = [row[2] for row in EXAMINATIONS["gomu"]]
        first_submit = anon.post("/api/examinations/submit", headers=h1, json={"power_id": "gomu", "answers": correct_gomu})
        self.assertEqual(first_submit.status_code, 200)
        self.assertEqual(first_submit.json()["bounty_awarded"], 500)
        self.assertEqual(anon.get("/api/profile", headers=h1).json()["bounty"], 500)

        self.assertEqual(anon.post("/api/powers/gomu/seal", headers=h1).status_code, 200)
        recover_submit = anon.post("/api/examinations/submit", headers=h1, json={"power_id": "gomu", "answers": correct_gomu})
        self.assertEqual(recover_submit.status_code, 200)
        self.assertEqual(recover_submit.json()["bounty_awarded"], 0)
        self.assertEqual(anon.get("/api/profile", headers=h1).json()["bounty"], 500)
        self.assertEqual(anon.post("/api/powers/equip", headers=h1, json={"power_id": "gomu", "equip": True}).status_code, 200)

        # Turn-based duel: unequipped Haki special fails (403); non-owner gets 403; victory grants server bounty + logs history
        duel_res = anon.post(
            "/api/battles/duel/start",
            headers=h1,
            json={"player_fighter": "Monkey D. Luffy", "opponent_fighter": "Buggy", "difficulty": "grand_line"},
        )
        self.assertEqual(duel_res.status_code, 200)
        duel = duel_res.json()
        self.assertEqual(duel["status"], "active")
        self.assertEqual(
            anon.post(f"/api/battles/duel/{duel['id']}/turn", headers=h2, json={"action": "strike"}).status_code,
            403,
        )
        self.assertEqual(
            anon.post(f"/api/battles/duel/{duel['id']}/turn", headers=h1, json={"action": "armament_guard"}).status_code,
            403,
        )

        # Fight turns until duel concludes
        last_turn = duel
        for step in range(20):
            if last_turn["status"] != "active":
                break
            act = "devil_fruit_special" if last_turn["player_stamina"] >= 25 else "strike"
            turn_res = anon.post(f"/api/battles/duel/{duel['id']}/turn", headers=h1, json={"action": act})
            self.assertEqual(turn_res.status_code, 200)
            last_turn = turn_res.json()
        self.assertIn(last_turn["status"], {"victory", "defeat"})
        self.assertGreaterEqual(len(anon.get("/api/battles", headers=h1).json()), 1)

        # Chat inline edit/replace truncates later messages and isolates by user
        with patch("app.main.get_provider", return_value=MockAIProvider()):
            c1 = anon.post("/api/chat", headers=h1, json={"message": "Original message"}).json()
            cid = c1["conversation_id"]
            uid1 = c1["user_message_id"]
            anon.post("/api/chat", headers=h1, json={"conversation_id": cid, "message": "Followup message"})
            self.assertEqual(
                anon.post(
                    "/api/chat",
                    headers=h2,
                    json={"conversation_id": cid, "message": "Tamper", "replace_from_message_id": uid1},
                ).status_code,
                403,
            )
            replaced = anon.post(
                "/api/chat",
                headers=h1,
                json={"conversation_id": cid, "message": "Edited message", "replace_from_message_id": uid1},
            )
            self.assertEqual(replaced.status_code, 200)
            conv_msgs = anon.get(f"/api/conversations/{cid}", headers=h1).json()["messages"]
            self.assertEqual(len(conv_msgs), 2)
            self.assertEqual(conv_msgs[0]["content"], "Edited message")

        # Profile returns Haki mastery (6), exam_records, battle_stats, and unlocked achievement(s)
        prof = anon.get("/api/profile", headers=h1).json()
        self.assertEqual(len(prof["haki_mastery"]), 6)
        self.assertGreaterEqual(len(prof["exam_records"]), 2)
        self.assertIn("duel_wins", prof["battle_stats"])
        ach_map = {a["id"]: a["unlocked"] for a in prof["achievements"]}
        self.assertTrue(ach_map["first_spark"])
        self.assertTrue(ach_map["arena_victor"])


if __name__ == "__main__":
    unittest.main()
