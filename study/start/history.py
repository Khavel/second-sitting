"""Audit earlier frozen runs without changing their signed-off inputs."""
import sys,tempfile,shutil,subprocess
from pathlib import Path
src=Path(__file__).resolve().parents[2]
with tempfile.TemporaryDirectory(dir=src) as tmp:
    root=Path(tmp)
    (root/'team').mkdir()
    (root/'src').mkdir()
    for study in ('tandem','release','relief'):
        shutil.copytree(src/'study'/study,root/'study'/study)
    for name in ('bridge.mjs','model.mjs','solver.mjs'):
        shutil.copyfile(src/'src'/name,root/'src'/name)
    for name,d in [('handler.py','team'),('team.mjs','src')]:
        shutil.copyfile(src/'study/start/original'/name,root/d/name)
    for script in ('tandem/audit.py','release/audit.py','relief/score.py'):
        subprocess.run([sys.executable,'-B',str(root/'study'/script)],check=True)
    assert (root/'study/relief/results.csv').read_bytes()==(src/'study/relief/results.csv').read_bytes()
