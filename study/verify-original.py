"""Run the exact archived second-pass scorer against the two modules used then."""
from pathlib import Path
import tempfile, shutil, sys, subprocess
study=Path(__file__).resolve().parent
with tempfile.TemporaryDirectory(dir=study.parent) as tmp:
    root=Path(tmp)
    shutil.copytree(study,root/'study',ignore=shutil.ignore_patterns('node_modules','__pycache__'))
    shutil.copytree(study/'second-pass/original',root/'src')
    subprocess.run([sys.executable,str(root/'study/second-pass/score.py')],check=True)
    for name in ['scores.csv','options.csv']:
        assert (root/'study/second-pass'/name).read_text()==(study/'second-pass'/name).read_text()
