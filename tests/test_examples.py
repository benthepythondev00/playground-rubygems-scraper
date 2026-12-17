import io
import json
import os
import runpy
import tempfile
import unittest
from contextlib import redirect_stdout, redirect_stderr
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "examples/gems.py"
ROWS = (ROOT / "examples/rails.json").read_bytes()


class ExampleTest(unittest.TestCase):
    def setUp(self):
        old = Path.cwd()
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.addCleanup(os.chdir, old)
        os.chdir(folder.name)
        self.receipt = Path(".gems-first-use.json")

    def invoke(self, content, *args):
        with patch("urllib.request.urlopen", return_value=io.BytesIO(content)) as send, \
                patch.dict(os.environ, APIFY_TOKEN="mock"), patch("sys.argv", [str(SCRIPT), *args]), \
                redirect_stdout(io.StringIO()) as out, redirect_stderr(io.StringIO()):
            runpy.run_path(str(SCRIPT), run_name="__main__")
            return json.loads(out.getvalue()), send

    def test_preview(self):
        preview, send = self.invoke(b'')
        send.assert_not_called()
        self.assertEqual(preview["input"], json.loads((ROOT / "examples/input.json").read_text()))
        self.assertFalse(self.receipt.exists())

    def test_first_use(self):
        rows, send = self.invoke(ROWS, "--run")
        self.assertEqual(rows, json.loads(ROWS))
        request = send.call_args.args[0]
        self.assertEqual(json.loads(request.data), {"query":"rails", "maxResults":3})
        self.assertEqual(request.get_header("Authorization"), "Bearer mock")
        self.assertEqual(request.full_url, "https://api.apify.com/v2/acts/benthepythondev~rubygems-scraper/"
                         "run-sync-get-dataset-items?memory=512&maxTotalChargeUsd=0.00605")
        self.invoke(json.dumps(rows[:1]).encode(), "--run")
        self.assertEqual(json.loads(self.receipt.read_text()), {"event":"first_nonempty_response", "rows":3})

    def test_bad_responses(self):
        for bad in [b"[]", b"no", b'[{"source":"other"}]', b"{}"]:
            with self.assertRaises(SystemExit):
                self.invoke(bad, "--run")
            self.assertFalse(self.receipt.exists())
