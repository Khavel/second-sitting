"""Optional single-user, loopback-only scan mode. No persistent credentials or stored images."""
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer as HTTPServer
from threading import Lock
import json
from pathlib import Path
from handler import scan,jpeg_ok,Config,boto3

host='127.0.0.1:3269'
folder=Path(__file__).resolve().parents[1]/'dist'
class Local(BaseHTTPRequestHandler):
    counter=Lock()
    def log_message(self,*args):pass
    def reply(self,status,data=b'{}',kind='application/json'):
        self.send_response(status)
        self.send_header('Content-Type',kind)
        self.send_header('Content-Length',str(len(data)))
        self.send_header('Cache-Control','no-store')
        self.end_headers()
        self.wfile.write(data)
    def do_GET(self):
        if self.headers.get('Host')!=host or self.path not in ('/','/desk','/index.html','/desk.html'):
            return self.reply(404)
        item='desk.html' if self.path.startswith('/desk') else 'index.html'
        self.reply(200,(folder/item).read_bytes(),'text/html; charset=utf-8')
    def do_POST(self):
        if (self.path!='/scan' or self.headers.get('Host')!=host or self.headers.get('Origin')!='http://'+host
            or self.headers.get('X-Shift-Consent')!='review' or self.headers.get('Content-Type')!='image/jpeg'):
            return self.reply(403)
        try:
            n=int(self.headers.get('Content-Length','0'))
            if not 200<=n<=800000:return self.reply(413)
            data=self.rfile.read(n)
            if not jpeg_ok(data):return self.reply(400)
            client=boto3.client('bedrock-runtime',region_name='eu-north-1',config=Config(
                connect_timeout=3, read_timeout=22,retries={'total_max_attempts':1}))
            with self.counter:
                if self.server.remaining<=0:return self.reply(429)
                self.server.remaining-=1
            draft,usage=scan(client,data)
            print('Tokens',usage['inputTokens'],usage['outputTokens'],flush=True)
            return self.reply(200,json.dumps(draft).encode())
        except ValueError:return self.reply(422)
        except Exception:return self.reply(503)
if __name__=='__main__':
    with HTTPServer(('127.0.0.1',3269),Local) as server:
        server.remaining=6
        print('http://'+host+'/#scan · Each explicit scan uses your AWS account. Six requests per process.',flush=True)
        server.serve_forever()
