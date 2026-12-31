"""Generate an isolated, synthetic editor publication for search QA only."""
from hashlib import sha256
import json
from pathlib import Path
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parent.parent
PHOTO_ID = '8bd7e974-a97c-4ef2-8a9f-6d934d319914'
TITLE = 'Ảnh thử nghiệm tìm kiếm · vệt mây giấy'
CAPTION = 'Một ảnh kiểm thử biên tập, không phải nội dung thật.'


def fixture_site(destination):
    destination = Path(destination)
    destination.mkdir(parents=True, exist_ok=False)
    for folder in ('pages', 'data', 'assets', 'tools'):
        shutil.copytree(ROOT / folder, destination / folder)
    # Existing non-personal site illustration; the editor uses the first 8
    # bytes of SHA-256 for the uploaded JPEG's filename.
    image = (ROOT / 'assets/img/small/share/hoi-lang.jpg').read_bytes()
    photo = 'tai-len/' + sha256(image).hexdigest()[:16] + '.jpg'
    path = destination / 'assets/img' / photo
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(image)
    content = destination / 'data/content.json'
    rows = json.loads(content.read_text())
    rows.insert(0, dict(id=PHOTO_ID, type='photo', title=TITLE, text=CAPTION,
                        category='sky', date='2026-03-14', photo=photo,
                        series='Chuyện kiểm thử', camera='Thiết bị kiểm thử'))
    content.write_text(json.dumps(rows, ensure_ascii=False))
    subprocess.run([sys.executable, '-B', destination / 'tools/dung_trang.py'], check=True)
    return destination / '_site', photo


if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit('Usage: photo_search_fixture.py NEW_TEMP_DIRECTORY')
    fixture_site(Path(sys.argv[1]).resolve())
