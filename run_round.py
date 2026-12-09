import base64
import json
import re
import subprocess
import sys
import tempfile
import urllib.request
from pathlib import Path

API_URL = "http://127.0.0.1:18792/v1/chat/completions"
MODEL = "openclaw-nyx"
GAME_DIR = Path(__file__).resolve().parent


def call_nyx(messages, max_tokens=9000, temperature=0.3):
    payload = {
        "model": MODEL,
        "messages": messages,
        "max_tokens": max_tokens,
        "temperature": temperature,
        "chat_template_kwargs": {"enable_thinking": False},
    }
    req = urllib.request.Request(
        API_URL,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=300) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    choice = data["choices"][0]
    print(f"  finish_reason={choice.get('finish_reason')} usage={data.get('usage')}")
    return choice["message"].get("content") or ""


def extract_block(text, tag):
    m = re.search(rf"<{tag}>\s*(.*?)\s*</{tag}>", text, re.DOTALL | re.IGNORECASE)
    return m.group(1).strip() if m else None


def apply_edits(html: str, reply: str):
    edits = re.findall(
        r"<EDIT>\s*<SEARCH>(.*?)</SEARCH>\s*<REPLACE>(.*?)</REPLACE>\s*</EDIT>",
        reply,
        re.DOTALL | re.IGNORECASE,
    )
    if not edits:
        return None, 0
    applied = 0
    for search, replace in edits:
        s = search.strip("\r\n")
        r = replace.strip("\r\n")
        if any(tok in r for tok in ("<EDIT>", "</EDIT>", "<SEARCH>", "</SEARCH>")):
            print(f"  [warn] Skipping malformed REPLACE block containing XML edit tags")
            continue
        if s in html:
            html = html.replace(s, r, 1)
            applied += 1
        else:
            print(f"  [warn] SEARCH block not found ({len(s)} chars): {s[:80]!r}...")
    return html, applied


def encode_image(path: Path) -> str:
    b64 = base64.b64encode(path.read_bytes()).decode("ascii")
    return f"data:image/png;base64,{b64}"


def check_js_syntax(html: str) -> tuple[bool, str]:
    m = re.search(r"<script[^>]*>(.*)</script>", html, re.DOTALL | re.IGNORECASE)
    if not m:
        return False, "Missing <script>...</script> block in index.html"
    tmp_path = None
    try:
        with tempfile.NamedTemporaryFile(
            suffix=".js", delete=False, mode="w", encoding="utf-8"
        ) as f:
            f.write(m.group(1))
            tmp_path = f.name
        res = subprocess.run(
            ["node", "--check", tmp_path],
            capture_output=True,
            text=True,
            timeout=15,
        )
        if res.returncode != 0:
            err = (res.stderr or res.stdout or "").strip()
            return False, err or f"node --check exited {res.returncode}"
        return True, "ok"
    finally:
        if tmp_path:
            Path(tmp_path).unlink(missing_ok=True)


def main():
    round_num = int(sys.argv[1]) if len(sys.argv) > 1 else 1
    critique = sys.argv[2] if len(sys.argv) > 2 else ""
    shot_name = sys.argv[3] if len(sys.argv) > 3 else ""

    notes = (GAME_DIR / "NOTES.md").read_text(encoding="utf-8")
    index_path = GAME_DIR / "index.html"
    current_html = index_path.read_text(encoding="utf-8") if index_path.exists() else ""

    if current_html:
        system_msg = (
            "You are an expert HTML5 game developer improving 'Critter Quest' in a single index.html file "
            "for a 6-year-old playing on iPhone Safari (390x844) and desktop. "
            "Because context is 16K, DO NOT rewrite the whole file unless necessary. "
            "Output ONLY targeted <EDIT> blocks and an updated <NOTES_MD> block:\n"
            "<EDIT>\n<SEARCH>\nexact existing lines from index.html\n</SEARCH>\n"
            "<REPLACE>\nreplacement lines\n</REPLACE>\n</EDIT>\n"
            "(repeat <EDIT>...</EDIT> as needed)\n"
            "<NOTES_MD>\nupdated NOTES.md\n</NOTES_MD>\n"
            "Make sure every <SEARCH> block matches index.html verbatim."
        )
        max_tok = 5000
    else:
        system_msg = (
            "You are an expert HTML5 game developer building 'Critter Quest', a Pokémon-style "
            "monster-catching RPG in a single self-contained index.html file (no external CDNs/libs). "
            "Target player: a 6-year-old playing on an iPhone Safari browser (390x844 portrait) or desktop. "
            "Output ONLY two XML-style blocks:\n"
            "<INDEX_HTML>\n...complete valid index.html...\n</INDEX_HTML>\n"
            "<NOTES_MD>\n...updated NOTES.md...\n</NOTES_MD>\n"
            "Never use placeholders or '...rest of code...'. Every line must be complete and runnable."
        )
        max_tok = 9500

    text_prompt = f"=== ROUND {round_num} ===\n\nCurrent NOTES.md:\n{notes}\n\n"
    if current_html:
        text_prompt += f"Current index.html ({len(current_html)} chars):\n{current_html}\n\n"
    if critique:
        text_prompt += f"Playtest & Visual Critique to fix/improve this round:\n{critique}\n\n"
    text_prompt += "Apply the fixes/improvements cleanly and update NOTES.md."

    user_parts = [{"type": "text", "text": text_prompt}]
    effective_shot = shot_name or "contact_sheet.png"
    p = GAME_DIR / "screenshots" / effective_shot
    if p.exists():
        user_parts.append({"type": "image_url", "image_url": {"url": encode_image(p)}})

    print(f"[Round {round_num}] Calling Qwen4-35B-A3B (openclaw-nyx)...")
    reply = call_nyx(
        [
            {"role": "system", "content": system_msg},
            {"role": "user", "content": user_parts},
        ],
        max_tokens=max_tok,
    )

    new_notes = extract_block(reply, "NOTES_MD")
    updated_html = None

    if current_html:
        edited_html, applied = apply_edits(current_html, reply)
        if edited_html and applied > 0:
            updated_html = edited_html
            print(f"[Round {round_num}] Applied {applied} <EDIT> block(s) to index.html ({len(updated_html)} chars).")

    if not updated_html:
        updated_html = extract_block(reply, "INDEX_HTML")
        if not updated_html:
            m = re.search(r"(<!DOCTYPE html.*</html>)", reply, re.DOTALL | re.IGNORECASE)
            if m:
                updated_html = m.group(1).strip()

    if not updated_html:
        (GAME_DIR / f"raw_round_{round_num}.txt").write_text(reply, encoding="utf-8")
        raise RuntimeError(f"Round {round_num}: Could not apply edits or extract <INDEX_HTML>. Saved raw_round_{round_num}.txt")

    ok, err = check_js_syntax(updated_html)
    if not ok:
        (GAME_DIR / f"raw_round_{round_num}.txt").write_text(reply, encoding="utf-8")
        raise RuntimeError(
            f"Round {round_num}: JS syntax check failed; keeping previous index.html. Error:\n{err}"
        )

    if current_html:
        (GAME_DIR / "index.html.bak").write_text(current_html, encoding="utf-8")

    index_path.write_text(updated_html, encoding="utf-8")
    if new_notes:
        (GAME_DIR / "NOTES.md").write_text(new_notes, encoding="utf-8")
    print(f"[Round {round_num}] Saved index.html ({len(updated_html)} chars) and NOTES.md (JS syntax OK).")


if __name__ == "__main__":
    main()
