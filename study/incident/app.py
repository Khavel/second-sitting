"""Line-oriented local bridge. No AWS SDK, network, database or API handler."""
import json
import sys
import types
from pathlib import Path

for name in ("boto3", "botocore", "botocore.config", "botocore.exceptions"):
    sys.modules[name] = types.ModuleType(name)
sys.modules["botocore.config"].Config = object
sys.modules["botocore.exceptions"].ClientError = Exception
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "team"))
import handler

for line in sys.stdin:
    try:
        msg = json.loads(line)
        if "plan" in msg:
            state = handler.initial(msg["plan"])
            q = msg["q"]
            assert handler.apply(state, [1, 0, 1, 0, q, 0])["status"] == "ok"
            assert handler.apply(state, [2, 1, 2, 0, q, q])["status"] == "ok"
            uid = 2
        uid += 1
        data = handler.apply(state, [uid, msg.get("rev", 0), msg.get("op", 0), 0,
                                     msg.get("a", 0), msg.get("b", 0)])
        status = data["status"]
        print(json.dumps(dict(rev=data["rev"], eta=data["plan"][3], due=data["plan"][2],
                              reserved=data["desks"][0][0], issued=data["desks"][0][3],
                              held=data["held"][0], short=data["shortage"], next=data["remedy"] or 0,
                              status="blocked" if status in ("invalid", "risk", "short") else status)),
              flush=True)
    except Exception as exc:
        print(json.dumps(dict(error=repr(exc))), flush=True)
