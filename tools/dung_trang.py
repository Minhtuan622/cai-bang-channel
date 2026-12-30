"""Dựng trang vào _site/: GitHub Actions đăng đúng thư mục này.

Trang nguồn nằm trong pages/ (chia nhóm cho dễ tìm) nhưng khi đăng đều về gốc,
nên địa chỉ không đổi. Xem thử ở máy:
    python3 tools/dung_trang.py && python3 -m http.server -d _site
"""
from pathlib import Path
import shutil
import subprocess
import sys

REPO = Path(__file__).resolve().parent.parent
SITE = REPO / '_site'


def build():
    shutil.rmtree(SITE, ignore_errors=True)
    for folder in ('assets', 'data'):
        shutil.copytree(REPO / folder, SITE / folder)
    for source in sorted((REPO / 'pages').glob('*/*')):
        target = SITE / source.name
        if target.exists():
            raise SystemExit(f'Hai trang trùng tên: {source.name}')
        shutil.copy2(source, target)
    subprocess.run([sys.executable, '-B', REPO / 'tools' / 'tao_trang.py'], check=True)


if __name__ == '__main__':
    build()
